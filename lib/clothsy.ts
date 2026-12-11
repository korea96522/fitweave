/**
 * Server-only client for the Clothsy AI try-on API.
 *
 * The API key never leaves the server: the browser talks to our route handlers,
 * and this module talks to api.clothsyai.fabricvton.com. Everything here follows
 * the published contract — idempotency keys, sync-then-poll, retry only on
 * retryable codes, 4 MB image ceiling and the 24 hour lifetime of image ids.
 */

const DEFAULT_BASE = "https://api.clothsyai.fabricvton.com/api/v1";

export const CLOTHSY_BASE = (process.env.CLOTHSY_API_BASE ?? DEFAULT_BASE).replace(/\/$/, "");

export type ClothsyErrorCode =
  | "MISSING_IDEMPOTENCY_KEY"
  | "INVALID_IMAGE_URL"
  | "IMAGE_DOWNLOAD_FAILED"
  | "UNSUPPORTED_IMAGE"
  | "INVALID_IMAGE_ID"
  | "INVALID_API_KEY"
  | "INSUFFICIENT_CREDITS"
  | "CONSENT_REQUIRED"
  | "NOT_FOUND"
  | "IMAGE_TOO_LARGE"
  | "PERSON_PHOTO_REJECTED"
  | "IMAGE_REJECTED"
  | "GARMENT_REJECTED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  | "START_FAILED"
  | "UNAVAILABLE"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export class ClothsyError extends Error {
  status: number;
  code: ClothsyErrorCode;
  retryable: boolean;
  retryAfterMs?: number;
  constructor(
    message: string,
    options: {
      status?: number;
      code?: ClothsyErrorCode;
      retryable?: boolean;
      retryAfterMs?: number;
    } = {},
  ) {
    super(message);
    this.name = "ClothsyError";
    this.status = options.status ?? 0;
    this.code = options.code ?? "UNKNOWN";
    this.retryable = options.retryable ?? false;
    this.retryAfterMs = options.retryAfterMs;
  }
}

/** Human copy for the codes a shopper can actually hit. */
export const FRIENDLY_ERRORS: Record<ClothsyErrorCode, string> = {
  MISSING_IDEMPOTENCY_KEY: "The request was missing its idempotency key.",
  INVALID_IMAGE_URL: "That image address could not be used.",
  IMAGE_DOWNLOAD_FAILED: "The garment photo could not be fetched.",
  UNSUPPORTED_IMAGE: "Use a JPEG or PNG photo.",
  INVALID_IMAGE_ID: "The uploaded photo expired — upload it again.",
  INVALID_API_KEY: "The Clothsy API key is missing or not valid.",
  INSUFFICIENT_CREDITS: "The try-on credits for this account are used up.",
  CONSENT_REQUIRED: "The person in the photo has to agree before a try-on runs.",
  NOT_FOUND: "That try-on could not be found.",
  IMAGE_TOO_LARGE: "That image is over 4 MB — resize it and try again.",
  PERSON_PHOTO_REJECTED: "Use a clear, full-length photo of one adult.",
  IMAGE_REJECTED: "That photo was rejected by the try-on service.",
  GARMENT_REJECTED: "This piece is not available for virtual try-on.",
  RATE_LIMITED: "Too many try-ons at once — give it a few seconds.",
  INTERNAL_ERROR: "Clothsy had a problem. Retrying is safe.",
  START_FAILED: "The try-on could not start. Nothing was charged.",
  UNAVAILABLE: "Try-on is briefly unavailable. Try again shortly.",
  NETWORK_ERROR: "The try-on service could not be reached.",
  UNKNOWN: "Something went wrong during the try-on.",
};

export const RETRYABLE_CODES: ClothsyErrorCode[] = [
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "START_FAILED",
  "UNAVAILABLE",
  "NETWORK_ERROR",
];

export function hasApiKey(): boolean {
  return Boolean(process.env.CLOTHSY_API_KEY?.trim());
}

function key(): string {
  const value = process.env.CLOTHSY_API_KEY?.trim();
  if (!value) {
    throw new ClothsyError("CLOTHSY_API_KEY is not configured", {
      code: "INVALID_API_KEY",
    });
  }
  return value;
}

type TryOnRequest = {
  personImageId?: string;
  personImageUrl?: string;
  garmentImageId?: string;
  garmentImageUrl?: string;
  title?: string;
  idempotencyKey: string;
  signal?: AbortSignal;
};

export type TryOnResult = {
  id: string;
  status: "success" | "failed";
  resultUrl: string | null;
  message?: string;
};

/** What GET /tryons/{id} returns: the same shape, plus the in-flight state. */
export type TryOnState = {
  id: string;
  status: "pending" | "success" | "failed";
  resultUrl: string | null;
  message?: string;
};

export type UploadedImage = {
  id: string;
  expiresAt: string;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  return undefined;
}

async function parseError(response: Response): Promise<ClothsyError> {
  let code: ClothsyErrorCode = "UNKNOWN";
  let message = response.statusText || "Request failed";
  try {
    const body = (await response.json()) as { error?: string; code?: string };
    if (body.code) code = body.code as ClothsyErrorCode;
    if (body.error) message = body.error;
  } catch {
    // A non-JSON body (proxy error page) keeps the status text.
  }
  const retryable = RETRYABLE_CODES.includes(code);
  return new ClothsyError(message, {
    status: response.status,
    code,
    retryable,
    retryAfterMs: parseRetryAfter(response.headers.get("retry-after")),
  });
}

type FetchOptions = {
  timeoutMs?: number;
  attempts?: number;
  baseDelayMs?: number;
  signal?: AbortSignal;
};

/**
 * One request with the retry policy from the API docs: retry 429/500/502/503
 * and network timeouts with the same idempotency key, backing off 1s, 2s, 4s.
 * Nothing is retried that needs a different request (400/401/402/403/413/422).
 */
async function clothsyFetch(
  path: string,
  init: RequestInit,
  options: FetchOptions = {},
): Promise<Response> {
  const { timeoutMs = 30_000, attempts = 3, baseDelayMs = 1_000, signal } = options;
  let lastError: ClothsyError | undefined;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort);

    try {
      const response = await fetch(`${CLOTHSY_BASE}${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${key()}`, ...(init.headers ?? {}) },
        signal: controller.signal,
        cache: "no-store",
      });

      if (response.ok) return response;

      const error = await parseError(response);
      if (!error.retryable || attempt === attempts) throw error;
      lastError = error;
      const wait = error.retryAfterMs ?? baseDelayMs * 2 ** (attempt - 1);
      await sleep(wait);
    } catch (error) {
      if (error instanceof ClothsyError) {
        if (!error.retryable || attempt === attempts) throw error;
        lastError = error;
        await sleep(baseDelayMs * 2 ** (attempt - 1));
        continue;
      }
      const aborted = error instanceof Error && error.name === "AbortError";
      const wrapped = new ClothsyError(
        aborted ? "The try-on request timed out" : "Could not reach Clothsy AI",
        { code: "NETWORK_ERROR", retryable: true },
      );
      if (attempt === attempts) throw wrapped;
      lastError = wrapped;
      await sleep(baseDelayMs * 2 ** (attempt - 1));
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  throw lastError ?? new ClothsyError("Try-on failed", { code: "UNKNOWN" });
}

export async function uploadImage(
  bytes: Uint8Array,
  contentType: string,
): Promise<UploadedImage> {
  const form = new FormData();
  const extension = contentType === "image/png" ? "png" : "jpg";
  form.append("file", new Blob([bytes], { type: contentType }), `photo.${extension}`);

  const response = await clothsyFetch("/images", { method: "POST", body: form }, { timeoutMs: 30_000 });
  return (await response.json()) as UploadedImage;
}

export async function getTryOn(id: string, signal?: AbortSignal): Promise<TryOnState> {
  const response = await clothsyFetch(`/tryons/${encodeURIComponent(id)}`, { method: "GET" }, { signal });
  return (await response.json()) as TryOnState;
}

function tryOnBody(request: TryOnRequest) {
  const body: Record<string, unknown> = { consent: true };
  if (request.personImageId) body.personImageId = request.personImageId;
  if (request.personImageUrl) body.personImageUrl = request.personImageUrl;
  if (request.garmentImageId) body.garmentImageId = request.garmentImageId;
  if (request.garmentImageUrl) body.garmentImageUrl = request.garmentImageUrl;
  if (request.title) body.title = request.title.slice(0, 120);
  return body;
}

/**
 * Sync endpoint first (most try-ons finish inside it), then poll whatever is
 * still pending. Never polls tighter than 2.5 s, and gives up after ~3 minutes
 * so a stuck job cannot hold a request open forever.
 */
export async function runTryOn(request: TryOnRequest): Promise<{ result: TryOnResult; pending: boolean }> {
  const response = await clothsyFetch(
    "/tryons/sync",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": request.idempotencyKey,
      },
      body: JSON.stringify(tryOnBody(request)),
    },
    { timeoutMs: 75_000, signal: request.signal, attempts: 2 },
  );

  const payload = (await response.json()) as TryOnState & { pollUrl?: string };
  if (response.status === 202 || payload.status === "pending") {
    return { result: await pollUntilDone(payload.id, request.signal), pending: true };
  }
  return {
    result: {
      id: payload.id,
      status: payload.status === "failed" ? "failed" : "success",
      resultUrl: payload.resultUrl,
      message: payload.message,
    },
    pending: false,
  };
}

export async function pollUntilDone(
  id: string,
  signal?: AbortSignal,
  { intervalMs = 2_500, maxMs = 180_000 }: { intervalMs?: number; maxMs?: number } = {},
): Promise<TryOnResult> {
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    await sleep(intervalMs);
    if (signal?.aborted) throw new ClothsyError("The try-on was cancelled", { code: "UNKNOWN" });
    const current = await getTryOn(id, signal);
    if (current.status === "success" || current.status === "failed") {
      return {
        id: current.id,
        status: current.status,
        resultUrl: current.resultUrl,
        message: current.message,
      };
    }
  }
  throw new ClothsyError("The try-on took too long", { code: "UNAVAILABLE", retryable: true });
}

/** Deterministic, content-addressed idempotency keys: the same photo + garment
 *  + step never bills twice, even across a server restart and a client retry. */
export function idempotencyKey(parts: (string | number)[]): string {
  return parts
    .map((part) => String(part).replace(/[^A-Za-z0-9_-]/g, "_"))
    .join("_")
    .slice(0, 128)
    .padEnd(8, "0");
}
