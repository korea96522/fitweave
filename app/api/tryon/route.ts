import { NextResponse } from "next/server";
import {
  ClothsyError,
  FRIENDLY_ERRORS,
  hasApiKey,
  runTryOn,
} from "@/lib/clothsy";
import { mockFrameForStep } from "@/lib/mock";
import { cacheGet, cacheSet, noteResult, noteStart } from "@/lib/serverState";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const IDEMPOTENCY = /^[A-Za-z0-9_-]{8,128}$/;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 12;
const starts: number[] = [];

function rateLimited(): number {
  const now = Date.now();
  while (starts.length && now - starts[0] > RATE_WINDOW_MS) starts.shift();
  if (starts.length >= RATE_MAX) {
    return RATE_WINDOW_MS - (now - starts[0]);
  }
  starts.push(now);
  return 0;
}

type Body = {
  personImageId?: string;
  personImageUrl?: string;
  garmentImageId?: string;
  garmentImageUrl?: string;
  title?: string;
  idempotencyKey?: string;
  consent?: boolean;
  step?: number;
};

function hasOnePerson(body: Body): boolean {
  return Boolean(body.personImageId) !== Boolean(body.personImageUrl);
}

function hasOneGarment(body: Body): boolean {
  return Boolean(body.garmentImageId) !== Boolean(body.garmentImageUrl);
}

/**
 * One step of a look. The browser sends the previous step's result as the next
 * step's person image, which is how a full outfit is woven from single-garment
 * calls. Everything chargeable goes through here so the key, the credit ledger
 * and the idempotency cache all live on one side of the wire.
 */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Send JSON.", code: "BAD_REQUEST" }, { status: 400 });
  }

  if (!body.idempotencyKey || !IDEMPOTENCY.test(body.idempotencyKey)) {
    return NextResponse.json(
      { error: FRIENDLY_ERRORS.MISSING_IDEMPOTENCY_KEY, code: "MISSING_IDEMPOTENCY_KEY" },
      { status: 400 },
    );
  }
  if (!hasOnePerson(body) || !hasOneGarment(body)) {
    return NextResponse.json(
      { error: "Give exactly one person image and one garment image.", code: "BAD_REQUEST" },
      { status: 400 },
    );
  }
  if (body.consent !== true) {
    return NextResponse.json(
      {
        error: FRIENDLY_ERRORS.CONSENT_REQUIRED,
        code: "CONSENT_REQUIRED",
        hint: "The shopper must confirm they are an adult and agree to the photo being processed.",
      },
      { status: 403 },
    );
  }

  const cached = cacheGet(body.idempotencyKey);
  if (cached) {
    return NextResponse.json({
      id: cached.id,
      status: cached.status,
      resultUrl: cached.resultUrl,
      message: cached.message,
      simulated: !hasApiKey(),
      cached: true,
      credits: 0,
      latencyMs: 0,
    });
  }

  const startedAt = Date.now();
  noteStart();

  if (!hasApiKey()) {
    // Demo mode: no key configured. Return the pre-rendered chain frame for this
    // step after a short delay so the UI's progress choreography is exercised.
    const step = typeof body.step === "number" ? body.step : 0;
    await new Promise((resolve) => setTimeout(resolve, 900 + step * 250));
    const resultUrl = mockFrameForStep(step);
    const result = { id: `demo_${body.idempotencyKey}`, status: "success" as const, resultUrl };
    cacheSet(body.idempotencyKey, result);
    noteResult(result, 0);
    return NextResponse.json({
      ...result,
      simulated: true,
      cached: false,
      credits: 0,
      latencyMs: Date.now() - startedAt,
    });
  }

  const wait = rateLimited();
  if (wait > 0) {
    return NextResponse.json(
      { error: FRIENDLY_ERRORS.RATE_LIMITED, code: "RATE_LIMITED", retryAfterMs: wait },
      { status: 429, headers: { "retry-after": String(Math.ceil(wait / 1000)) } },
    );
  }

  try {
    const { result } = await runTryOn({
      personImageId: body.personImageId,
      personImageUrl: body.personImageUrl,
      garmentImageId: body.garmentImageId,
      garmentImageUrl: body.garmentImageUrl,
      title: body.title,
      idempotencyKey: body.idempotencyKey,
      signal: request.signal,
    });

    const credits = result.status === "success" ? 1 : 0;
    cacheSet(body.idempotencyKey, result);
    noteResult(result, credits);

    return NextResponse.json(
      {
        id: result.id,
        status: result.status,
        resultUrl: result.resultUrl,
        message: result.message,
        simulated: false,
        cached: false,
        credits,
        latencyMs: Date.now() - startedAt,
      },
      { status: result.status === "success" ? 200 : 200 },
    );
  } catch (error) {
    if (error instanceof ClothsyError) {
      noteResult({ id: "failed", status: "failed", resultUrl: null }, 0);
      return NextResponse.json(
        {
          error: FRIENDLY_ERRORS[error.code] ?? error.message,
          detail: error.message,
          code: error.code,
          retryable: error.retryable,
          latencyMs: Date.now() - startedAt,
        },
        { status: error.status && error.status >= 400 ? error.status : 502 },
      );
    }
    noteResult({ id: "failed", status: "failed", resultUrl: null }, 0);
    return NextResponse.json(
      { error: "Something went wrong.", code: "UNKNOWN", latencyMs: Date.now() - startedAt },
      { status: 500 },
    );
  }
}
