"use client";

import type { ApiMode, Garment } from "./types";

export type StepResponse = {
  id: string;
  status: "success" | "failed";
  resultUrl: string | null;
  message?: string;
  simulated: boolean;
  cached: boolean;
  credits: number;
  latencyMs: number;
};

export type StepError = {
  error: string;
  code: string;
  retryable?: boolean;
  retryAfterMs?: number;
};

export class StepFailure extends Error {
  code: string;
  retryable: boolean;
  status: number;
  constructor(message: string, code: string, status: number, retryable = false) {
    super(message);
    this.name = "StepFailure";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getHealth(): Promise<ApiMode> {
  const response = await fetch("/api/health", { cache: "no-store" });
  const data = await response.json();
  return {
    mode: data.mode,
    keyConfigured: data.keyConfigured,
    creditsUsed: data.stats?.creditsUsed ?? 0,
    creditsSavedByCache: data.stats?.cacheHits ?? 0,
    tryOns: data.stats?.tryOns ?? 0,
    failures: data.stats?.failures ?? 0,
  };
}

/** SHA-256 of the inputs, shaped for the API's idempotency-key alphabet. */
export async function contentKey(parts: (string | number)[]): Promise<string> {
  const raw = parts.join("|");
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return `fw_${hex.slice(0, 62)}`;
  }
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  return `fw_${hash.toString(36)}_${raw.length}`;
}

export async function uploadPhoto(file: File): Promise<{ id: string; simulated: boolean }> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch("/api/images", { method: "POST", body: form });
  const data = await response.json();
  if (!response.ok) {
    throw new StepFailure(data.error ?? "Upload failed", data.code ?? "UNKNOWN", response.status);
  }
  return { id: data.id as string, simulated: Boolean(data.simulated) };
}

/** Fetch one of our own catalogue images as a File so it can be uploaded. */
export async function garmentFile(garment: Garment): Promise<File> {
  const response = await fetch(garment.image);
  const blob = await response.blob();
  return new File([blob], `${garment.id}.jpg`, { type: blob.type || "image/jpeg" });
}

type RunStepArgs = {
  person: { imageId?: string; imageUrl?: string };
  garmentImageId?: string;
  garmentImageUrl?: string;
  title: string;
  idempotencyKey: string;
  step: number;
  signal?: AbortSignal;
};

/**
 * Call our own route with the retry behaviour the browser needs: one retry for
 * a rate limit after the server's Retry-After, one retry for a 5xx. A 4xx that
 * asks for a different photo is surfaced immediately.
 */
export async function runStep(args: RunStepArgs): Promise<StepResponse> {
  const payload = {
    personImageId: args.person.imageId,
    personImageUrl: args.person.imageUrl,
    garmentImageId: args.garmentImageId,
    garmentImageUrl: args.garmentImageUrl,
    title: args.title.slice(0, 120),
    idempotencyKey: args.idempotencyKey,
    // The consent gate has run in the UI before any step is dispatched.
    consent: true,
    step: args.step,
  };

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch("/api/tryon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: args.signal,
    });
    const data = (await response.json()) as StepResponse & StepError;

    if (response.ok) {
      if (data.status !== "success") {
        throw new StepFailure(data.message ?? "That try-on did not finish.", "TRYON_FAILED", 200);
      }
      return data;
    }

    const retryable = Boolean(data.retryable) || response.status === 429 || response.status >= 500;
    if (attempt < 3 && retryable) {
      const wait = data.retryAfterMs ?? (response.status === 429 ? 5_000 : 1_200 * attempt);
      await sleep(wait);
      continue;
    }
    throw new StepFailure(
      data.error ?? "Try-on failed",
      data.code ?? "UNKNOWN",
      response.status,
      retryable,
    );
  }

  throw new StepFailure("Try-on failed", "UNKNOWN", 0);
}
