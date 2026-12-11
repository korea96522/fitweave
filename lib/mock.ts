import type { TryOnResult } from "./clothsy";

/**
 * Demo frames. They were rendered once, ahead of time, as a real three-step
 * chain (base photo → knit → trousers → coat) so the demo mode shows what the
 * pipeline produces rather than a grey placeholder. Every simulated result is
 * labelled in the UI as "Demo render".
 */
export const MOCK_FRAMES = [
  "/mock/step1-sweater.jpg",
  "/mock/step2-trousers.jpg",
  "/mock/step3-coat.jpg",
];

export function mockFrameForStep(step: number): string {
  const index = Math.min(Math.max(step, 0), MOCK_FRAMES.length - 1);
  return MOCK_FRAMES[index];
}

export function mockResult(step: number, latencyMs = 1_400): TryOnResult {
  return {
    id: `demo_${step}_${Date.now().toString(36)}`,
    status: "success",
    resultUrl: mockFrameForStep(step),
  };
}
