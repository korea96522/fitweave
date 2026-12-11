import type { TryOnResult } from "./clothsy";

/**
 * Process-local state for one demo server: an idempotency cache and a credit
 * ledger. A production build would move both to Redis/Postgres; for the
 * hackathon build this is enough to prove the behaviour (retries never bill
 * twice, the studio can show what it spent) without a database dependency.
 */

type CacheEntry = { result: TryOnResult; storedAt: number };

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map<string, CacheEntry>();

export type Stats = {
  tryOns: number;
  successes: number;
  failures: number;
  creditsUsed: number;
  cacheHits: number;
  startedAt: number;
};

const state: Stats = {
  tryOns: 0,
  successes: 0,
  failures: 0,
  creditsUsed: 0,
  cacheHits: 0,
  startedAt: Date.now(),
};

export function cacheGet(key: string): TryOnResult | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.storedAt > CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  state.cacheHits += 1;
  return hit.result;
}

export function cacheSet(key: string, result: TryOnResult): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].storedAt - b[1].storedAt)[0];
    if (oldest) cache.delete(oldest[0]);
  }
  cache.set(key, { result, storedAt: Date.now() });
}

export function noteStart(): void {
  state.tryOns += 1;
}

export function noteResult(result: TryOnResult, credits: number): void {
  if (result.status === "success") {
    state.successes += 1;
    state.creditsUsed += credits;
  } else {
    state.failures += 1;
  }
}

export function getStats(): Stats & { cachedEntries: number } {
  return { ...state, cachedEntries: cache.size };
}

export function resetStats(): void {
  state.tryOns = 0;
  state.successes = 0;
  state.failures = 0;
  state.creditsUsed = 0;
  state.cacheHits = 0;
  state.startedAt = Date.now();
}
