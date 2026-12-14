"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { fitLook } from "@/lib/fit";
import { scoreOutfit } from "@/lib/stylist";
import { FitExplainPanel } from "./FitExplainPanel";
import { useStudio } from "./StudioProvider";
import { Icon, Label, ScoreBar } from "./ui";

const RISK_COPY = {
  low: "Low return risk",
  medium: "Medium return risk",
  high: "High return risk",
} as const;

const CONFIDENCE_DOT = {
  high: "bg-forest",
  medium: "bg-accent",
  low: "bg-ink/40",
} as const;

export function ResultView() {
  const { run, photo, selectedItems, body, brief, saveLook, looks } = useStudio();
  const [active, setActive] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState(50);
  const [lookName, setLookName] = useState("");
  const [saved, setSaved] = useState(false);

  const frames = run.frames;
  const current = useMemo(() => {
    if (!frames.length) return null;
    const index = active ?? frames.length - 1;
    return frames[Math.min(index, frames.length - 1)];
  }, [frames, active]);

  const evaluation = useMemo(() => scoreOutfit(selectedItems, brief), [selectedItems, brief]);
  const fit = useMemo(() => fitLook(selectedItems, body), [selectedItems, body]);
  const total = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const simulated = frames.some((frame) => frame.simulated);

  if (!current) return null;

  const copyList = async () => {
    const text = selectedItems
      .map((item) => `${item.name} — ${item.colour.name} — $${item.price}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(`${text}\nTotal $${total}`);
    } catch {
      // Clipboard can be blocked; the list is on screen anyway.
    }
  };

  const download = async () => {
    try {
      const response = await fetch(current.imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fitweave-${current.garmentId}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(current.imageUrl, "_blank", "noopener");
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Label>04 — The look</Label>
          {simulated ? (
            <span className="rounded-full border border-accent/30 bg-accent/5 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-accent">
              demo render
            </span>
          ) : (
            <span className="rounded-full border border-forest/25 bg-forest/5 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-forest">
              clothsy ai
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11.5px] text-muted">
          <span>{selectedItems.length} pieces</span>
          <span className="text-ink">${total}</span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div className="relative overflow-hidden rounded-xl border border-line bg-paper">
            <div className="relative aspect-[3/4] w-full">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.dataUrl} alt="Original photo" className="absolute inset-0 h-full w-full object-cover" />
              ) : null}
              <div
                className="absolute inset-0"
                style={{ clipPath: compare ? `inset(0 0 0 ${split}%)` : undefined }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.imageUrl}
                  alt={`AI-generated try-on of you wearing ${current.garmentName}`}
                  className="h-full w-full object-cover"
                />
              </div>
              {compare ? (
                <div
                  className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-paper/90"
                  style={{ left: `${split}%` }}
                >
                  <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper px-1.5 py-1 text-[9px] tracking-wide text-ink shadow">
                    ⟷
                  </span>
                </div>
              ) : null}
              <div className="absolute left-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] tracking-wide text-paper">
                Step {current.step + 1} · {current.garmentName}
              </div>
            </div>
          </div>

          {compare ? (
            <div className="mt-2 flex items-center gap-3">
              <span className="text-[10.5px] text-muted">you</span>
              <input
                type="range"
                min={0}
                max={100}
                value={split}
                onChange={(event) => setSplit(Number(event.target.value))}
                className="w-full"
                aria-label="Compare original and try-on"
              />
              <span className="text-[10.5px] text-muted">look</span>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {frames.map((frame, index) => (
              <button
                key={frame.garmentId + index}
                type="button"
                onClick={() => setActive(index)}
                className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10.5px] transition ${
                  (active ?? frames.length - 1) === index
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                <span className="tabular-nums opacity-60">{index + 1}</span>
                {frame.garmentName}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCompare((value) => !value)}
              className={`ml-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
                compare ? "border-accent text-accent" : "border-line text-muted hover:text-ink"
              }`}
            >
              <Icon name="layers" size={12} /> Compare with you
            </button>
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            AI-generated try-on preview made with Clothsy AI. Fit, colour and drape may differ from
            the real garment. Result links expire after 24 hours — save what you want to keep.
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-line/80 bg-paper/60 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium">
                <Icon name="spark" size={13} className="text-accent" /> Why this look
              </span>
              <span className="text-[10.5px] tabular-nums text-muted">{Math.round(evaluation.score * 100)}/100</span>
            </div>
            <ScoreBar value={evaluation.score} tone="accent" />
            <ul className="mt-2.5 space-y-1.5">
              {evaluation.reasons.map((reason) => (
                <li key={reason} className="flex items-start gap-1.5 text-[11px] leading-snug text-muted">
                  <Icon name="check" size={11} className="mt-[2px] shrink-0 text-forest" />
                  {reason}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line/80 p-3.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11.5px] font-medium">Fit verdict</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${
                  fit.overall === "low"
                    ? "bg-forest/10 text-forest"
                    : fit.overall === "medium"
                      ? "bg-accent/10 text-accent"
                      : "bg-ink/10 text-ink"
                }`}
              >
                {RISK_COPY[fit.overall]}
              </span>
            </div>
            <p className="mb-2.5 text-[11px] text-muted">{fit.headline}</p>
            <div className="space-y-2">
              {fit.advice.map((advice) => {
                const garment = selectedItems.find((item) => item.id === advice.garmentId);
                if (!garment) return null;
                return (
                  <details key={advice.garmentId} className="group rounded-lg border border-line/70 bg-surface px-2.5 py-2">
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-[11.5px]">
                      <span className={`h-1.5 w-1.5 rounded-full ${CONFIDENCE_DOT[advice.confidence]}`} />
                      <span className="min-w-0 flex-1 truncate">{garment.name}</span>
                      <span className="font-medium">size {advice.size}</span>
                      <span className="text-muted transition group-open:rotate-90">›</span>
                    </summary>
                    <ul className="mt-1.5 space-y-1 border-t border-line/60 pt-1.5">
                      {advice.notes.map((note) => (
                        <li key={note} className="text-[10.5px] leading-snug text-muted">
                          {note}
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })}
            </div>
            <Link href="/closet#body" className="mt-2.5 inline-block text-[10.5px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
              Adjust your measurements
            </Link>
          </div>

          <FitExplainPanel items={selectedItems} body={body} />

          <div className="rounded-xl border border-line/80 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11.5px] font-medium">The list</span>
              <button type="button" onClick={() => void copyList()} className="text-[10.5px] text-muted hover:text-ink">
                Copy
              </button>
            </div>
            <ul className="space-y-1.5">
              {selectedItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="truncate">
                    {item.name}
                    <span className="text-muted"> · {item.colour.name}</span>
                  </span>
                  <span className="tabular-nums text-muted">${item.price}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2 text-[11.5px]">
              <span className="text-muted">Total</span>
              <span className="font-medium tabular-nums">${total}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex gap-1.5">
              <input
                value={lookName}
                onChange={(event) => setLookName(event.target.value)}
                placeholder="Name this look"
                className="min-w-0 flex-1 rounded-full border border-line bg-surface px-3 py-2 text-[12px] outline-none placeholder:text-muted/70 focus:border-ink/40"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  saveLook(lookName);
                  setLookName("");
                  setSaved(true);
                  window.setTimeout(() => setSaved(false), 2000);
                }}
              >
                {saved ? "Saved" : "Save"}
              </button>
            </div>
            <button type="button" className="btn-ghost w-full" onClick={() => void download()}>
              <Icon name="download" size={13} /> Download this photo
            </button>
            {looks.length ? (
              <Link href="/looks" className="block text-center text-[10.5px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
                {looks.length} saved {looks.length === 1 ? "look" : "looks"}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
