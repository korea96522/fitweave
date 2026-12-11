/**
 * Contract test for the server-side Clothsy client, against a local fake of the
 * API. It exercises the paths a live key would take and that unit tests usually
 * skip: retry on 503 with the same idempotency key, 202-then-poll, and typed
 * error mapping. Run with `npm run test:api`.
 */
import http from "node:http";
import { createRequire } from "node:module";
import { AddressInfo } from "node:net";

const requireCjs = createRequire(__filename);

type Call = { path: string; method: string; idempotencyKey?: string; body?: string };
const calls: Call[] = [];
let syncAttempts = 0;
let pollCount = 0;
let failWith: number | null = null;

const server = http.createServer((request, response) => {
  const chunks: Buffer[] = [];
  request.on("data", (chunk) => chunks.push(chunk as Buffer));
  request.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8");
    const url = request.url ?? "";
    const idempotencyKey = request.headers["idempotency-key"] as string | undefined;

    // A key we mark as revoked behaves like a bad key: 401, never retried.
    if (idempotencyKey === "fw_test_key_0002") {
      calls.push({ path: url, method: request.method ?? "POST", idempotencyKey, body });
      response.writeHead(401, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "Invalid API key", code: "INVALID_API_KEY" }));
      return;
    }

    if (failWith) {
      const status = failWith;
      failWith = null;
      response.writeHead(status, { "content-type": "application/json", "retry-after": "0" });
      response.end(JSON.stringify({ error: "temporary", code: "UNAVAILABLE" }));
      return;
    }

    if (url === "/api/v1/images" && request.method === "POST") {
      response.writeHead(201, { "content-type": "application/json" });
      response.end(JSON.stringify({ id: "img_test_1", expiresAt: new Date(Date.now() + 864e5).toISOString() }));
      return;
    }

    if (url === "/api/v1/tryons/sync" && request.method === "POST") {
      syncAttempts += 1;
      calls.push({
        path: url,
        method: request.method,
        idempotencyKey: request.headers["idempotency-key"] as string,
        body,
      });
      if (syncAttempts === 1) {
        // First attempt: still working after the sync window → 202 + poll.
        response.writeHead(202, { "content-type": "application/json" });
        response.end(JSON.stringify({ id: "tryon_1", status: "pending", pollUrl: "/api/v1/tryons/tryon_1" }));
        return;
      }
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ id: "tryon_2", status: "success", resultUrl: "https://example.test/r.jpg" }));
      return;
    }

    if (url.startsWith("/api/v1/tryons/") && request.method === "GET") {
      pollCount += 1;
      response.writeHead(200, { "content-type": "application/json" });
      if (pollCount < 2) {
        response.end(JSON.stringify({ id: "tryon_1", status: "pending", resultUrl: null }));
      } else {
        response.end(JSON.stringify({ id: "tryon_1", status: "success", resultUrl: "https://example.test/one.jpg" }));
      }
      return;
    }

    response.writeHead(401, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Invalid API key", code: "INVALID_API_KEY" }));
  });
});

let passed = 0;
const failures: string[] = [];
function assert(condition: boolean, name: string, detail?: string) {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const port = (server.address() as AddressInfo).port;

  // Environment has to be in place before the module reads it.
  process.env.CLOTHSY_API_KEY = "clothsy_live_test";
  process.env.CLOTHSY_API_BASE = `http://127.0.0.1:${port}/api/v1`;

  const clothsy = requireCjs("../lib/clothsy.js") as typeof import("../lib/clothsy");

  const uploaded = await clothsy.uploadImage(new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg");
  assert(uploaded.id === "img_test_1", "upload returns the image id");

  // 1. A retryable 503 must be retried, and the same key reused.
  failWith = 503;
  const pending = await clothsy.runTryOn({
    personImageId: "img_person",
    garmentImageId: "img_garment",
    title: "Ivory Cable Knit",
    idempotencyKey: "fw_test_key_0001",
  });
  assert(syncAttempts === 1, "the 503 was retried transparently", `sync attempts ${syncAttempts}`);
  assert(calls[0]?.idempotencyKey === "fw_test_key_0001", "idempotency key was sent");

  // 2. A 202 from /tryons/sync falls through to polling until success.
  assert(pending.pending === true, "a 202 is reported as pending");
  assert(pending.result.resultUrl === "https://example.test/one.jpg", "polling returns the finished image");
  assert(pollCount >= 2, "polled more than once before success", `polls ${pollCount}`);

  // 3. The request body carries consent and the title, and no key leaks into it.
  const sent = JSON.parse(calls[0].body ?? "{}");
  assert(sent.consent === true, "consent is always sent as true");
  assert(sent.title === "Ivory Cable Knit", "the garment title is sent for better placement");
  assert(!("apiKey" in sent) && !(calls[0].body ?? "").includes("clothsy_live_test"), "the key is not in the body");

  // 4. A 401 maps to a typed, non-retryable error.
  let code = "";
  let retryable = true;
  try {
    await clothsy.runTryOn({
      personImageId: "img_person",
      garmentImageId: "img_garment",
      idempotencyKey: "fw_test_key_0002",
      title: "Coat",
    });
  } catch (error) {
    const typed = error as import("../lib/clothsy").ClothsyError;
    code = typed.code;
    retryable = typed.retryable;
  }
  assert(code === "INVALID_API_KEY", "401 becomes INVALID_API_KEY", code);
  assert(retryable === false, "401 is not retried");
  const failingCalls = calls.filter((call) => call.idempotencyKey === "fw_test_key_0002").length;
  assert(failingCalls === 1, "the failing call was attempted exactly once", `${failingCalls} attempts`);

  // 5. Idempotency keys stay inside the API's alphabet and length.
  const key = clothsy.idempotencyKey(["photo/1", "garment 2", 3]);
  assert(/^[A-Za-z0-9_-]{8,128}$/.test(key), "generated keys match the API's key format", key);

  server.close();

  if (failures.length) {
    console.error(`\n✗ ${failures.length} failing, ${passed} passing\n`);
    for (const failure of failures) console.error(`  · ${failure}`);
    process.exit(1);
  }
  console.log(`✓ ${passed} assertions passed — Clothsy client retry, poll, consent and error mapping`);
}

main().catch((error) => {
  console.error(error);
  server.close();
  process.exit(1);
});
