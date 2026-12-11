"use client";

import { useEffect, useState } from "react";
import type { Garment } from "@/lib/types";
import { useStudio } from "./StudioProvider";
import { Icon, Label, Spinner } from "./ui";

function seconds(from?: number, to?: number): string {
  if (!from) return "0.0";
  const end = to ?? Date.now();
  return ((end - from) / 1000).toFixed(1);
}

export function RunView() {
  const { run, cancel, start, selectedItems, reset, mode } = useStudio();
  const [, setTick] = useState(0);
  const busy = run.stage === "preparing" || run.stage === "composing";

  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => setTick((value) => value + 1), 250);
    return () => window.clearInterval(id);
  }, [busy]);

  const order = ["top", "bottom", "outer"] as const;
  const steps = order
    .map((category) => selectedItems.find((item) => item.category === category))
    .filter((item): item is Garment => Boolean(item));

  const failed = run.stage === "failed" || run.stage === "cancelled";

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card md:p-5">
      <div className="mb-4 flex items-center justify-between">
        <Label>03 — Weave</Label>
        {busy ? (
          <button
            type="button"
            onClick={cancel}
            className="rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:text-ink"
          >
            Cancel
          </button>
        ) : (
          <span className="text-[11px] text-muted">
            {run.stage === "done" ? "finished" : failed ? "stopped" : "ready"}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <Stage
          label="Upload the photos"
          state={run.stage === "preparing" ? "active" : run.frames.length || run.stage === "done" ? "done" : "idle"}
        />
        {steps.map((garment, index) => {
          const frame = run.frames.find((f) => f.step === index);
          const active = busy && run.activeStep === index;
          return (
            <div
              key={garment.id}
              className={`flex items-center gap-3 rounded-xl border px-2.5 py-2 transition ${
                active ? "border-accent/40 bg-accent/5" : "border-line/70 bg-paper/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={garment.image} alt={garment.name} className="h-10 w-10 rounded-lg border border-line object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px]">{garment.name}</div>
                <div className="text-[10.5px] text-muted">
                  {frame
                    ? `${(frame.latencyMs / 1000).toFixed(1)}s · ${frame.simulated ? "demo render" : `${frame.credits} credit`}`
                    : active
                      ? "placing the garment…"
                      : "queued"}
                </div>
              </div>
              <div className="shrink-0 text-muted">
                {frame ? (
                  <Icon name="check" size={14} className="text-forest" />
                ) : active ? (
                  <Spinner />
                ) : (
                  <span className="text-[10px] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                )}
              </div>
            </div>
          );
        })}
        <div className="flex items-center justify-between rounded-xl border border-line/70 px-2.5 py-2 text-[11px]">
          <span className="text-muted">
            {run.stage === "done"
              ? `Woven in ${seconds(run.startedAt, run.finishedAt)}s`
              : busy
                ? `Weaving · ${seconds(run.startedAt)}s`
                : "Single chain — each result feeds the next step"}
          </span>
          <span className="tabular-nums text-muted">
            {run.frames.length}/{steps.length}
          </span>
        </div>
      </div>

      {busy ? (
        <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-line">
          <div className="h-full w-1/3 animate-sweep rounded-full bg-accent" />
        </div>
      ) : null}

      {failed ? (
        <div className="mt-3 space-y-2 rounded-xl border border-accent/25 bg-accent/5 p-3">
          <p className="text-[12px] font-medium text-accent">
            {run.stage === "cancelled" ? "Stopped" : "That step did not finish"}
          </p>
          <p className="text-[11.5px] leading-relaxed text-muted">
            {run.error ?? "You stopped the weave. Nothing after this point was charged."}
          </p>
          {run.errorCode === "PERSON_PHOTO_REJECTED" || run.errorCode === "IMAGE_REJECTED" ? (
            <p className="text-[11.5px] leading-relaxed text-muted">
              A photo works best as a tight head-to-toe shot where you fill the frame — one adult,
              standing and facing the camera. A wider shot with a lot of empty space can be rejected.
            </p>
          ) : null}
          <div className="flex gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={reset}>
              Dismiss
            </button>
            <button type="button" className="btn-primary" onClick={() => void start()}>
              <Icon name="refresh" size={13} /> Try again
            </button>
          </div>
          {mode?.mode === "live" ? (
            <p className="text-[10.5px] text-muted">
              Retries reuse the same idempotency key, so a retried step is never billed twice.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Stage({ label, state }: { label: string; state: "idle" | "active" | "done" }) {
  return (
    <div className="flex items-center gap-2 px-1 text-[11.5px]">
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
          state === "done" ? "border-forest bg-forest text-paper" : state === "active" ? "border-accent" : "border-line"
        }`}
      >
        {state === "done" ? <Icon name="check" size={9} /> : state === "active" ? <span className="h-1.5 w-1.5 rounded-full bg-accent" /> : null}
      </span>
      <span className={state === "idle" ? "text-muted" : "text-ink"}>{label}</span>
    </div>
  );
}
