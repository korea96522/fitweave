"use client";

import { useMemo, useState } from "react";
import { explainFit } from "@/lib/explain";
import type { BodyProfile, Garment } from "@/lib/types";
import { Icon } from "./ui";

/**
 * The collapsible "how this score was made" panel that sits under the fit
 * verdict. Closed by default so the result stays a photo, one click open for a
 * shopper (or a judge) who wants to check the three inputs against the size
 * chart and the body profile.
 */
export function FitExplainPanel({ items, body }: { items: Garment[]; body: BodyProfile }) {
  const [open, setOpen] = useState(false);
  const explained = useMemo(() => explainFit(items, body), [items, body]);

  return (
    <div id="fit-explain" className="rounded-xl border border-line/80 bg-paper/40">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="fit-explain-body"
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left"
      >
        <Icon name="info" size={12} className="shrink-0 text-muted" />
        <span className="flex-1 text-[11.5px] font-medium">How this score was made</span>
        <span className="text-[10px] text-muted">{open ? "Hide" : "3 inputs"}</span>
        <span className={`text-[13px] leading-none text-muted transition ${open ? "rotate-90" : ""}`}>›</span>
      </button>

      {open ? (
        <div id="fit-explain-body" className="space-y-2.5 border-t border-line/70 px-3.5 py-2.5">
          <ol className="space-y-1.5">
            {explained.lines.map((line, index) => (
              <li key={line.label} className="flex items-start gap-2">
                <span className="mt-[1px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[9.5px] tabular-nums text-muted">
                  {index + 1}
                </span>
                <span className="text-[10.5px] leading-snug text-muted">
                  <span className="font-medium text-ink">{line.label}.</span> {line.text}
                </span>
              </li>
            ))}
          </ol>

          <div className="rounded-lg border border-line/60 bg-surface px-2.5 py-2">
            <p className="text-[10.5px] leading-relaxed text-ink/80">{explained.impact.en}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">{explained.impact.ko}</p>
          </div>

          <p className="text-[9.5px] leading-relaxed text-muted/80">
            The score is qualitative — low, medium or high from the measurements above. No return-rate
            reduction is claimed, because we have not measured one.
          </p>
        </div>
      ) : null}
    </div>
  );
}
