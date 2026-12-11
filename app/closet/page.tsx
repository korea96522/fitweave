"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GARMENTS } from "@/lib/garments";
import { recommendSize } from "@/lib/fit";
import type { Category } from "@/lib/types";
import { useStudio } from "@/components/StudioProvider";
import { Icon, Label, ScoreBar } from "@/components/ui";

const FILTERS: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "top", label: "Tops" },
  { id: "bottom", label: "Bottoms" },
  { id: "outer", label: "Outer" },
];

export default function ClosetPage() {
  const { body, setBody, pick, selection } = useStudio();
  const [filter, setFilter] = useState<"all" | Category>("all");

  const visible = useMemo(
    () => (filter === "all" ? GARMENTS : GARMENTS.filter((garment) => garment.category === filter)),
    [filter],
  );

  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-10 pt-10 md:px-8">
      <div className="flex flex-col gap-6 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Label>The wardrobe</Label>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.95] tracking-tightest">
            Eight pieces. <span className="italic text-accent">Infinite Tuesdays.</span>
          </h1>
          <p className="mt-3 max-w-[560px] text-[13px] leading-relaxed text-muted">
            A curated capsule with the attributes the stylist reasons over — warmth, formality, colour and
            cut — plus the flat measurements the fit engine needs. Add any of them to the studio look.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chip"
              data-active={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((garment) => {
          const advice = recommendSize(garment, body);
          const isPicked = selection[garment.category] === garment.id;
          return (
            <article
              key={garment.id}
              className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
            >
              <div className="relative aspect-square overflow-hidden bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={garment.image}
                  alt={garment.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute left-3 top-3 rounded-full bg-paper/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-ink">
                  {garment.category === "outer" ? "outer" : garment.category}
                </div>
              </div>
              <div className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-medium leading-tight">{garment.name}</h2>
                    <p className="text-[11px] text-muted">
                      {garment.line} · {garment.material}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12.5px] tabular-nums">${garment.price}</span>
                </div>

                <p className="text-[11.5px] italic leading-relaxed text-muted">&ldquo;{garment.note}&rdquo;</p>

                <div className="grid grid-cols-2 gap-3 border-t border-line/70 pt-2.5">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-muted">
                      <span>Warmth</span>
                      <span className="tabular-nums">{garment.warmth}/5</span>
                    </div>
                    <ScoreBar value={garment.warmth / 5} />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-muted">
                      <span>Formality</span>
                      <span className="tabular-nums">{garment.formality}/5</span>
                    </div>
                    <ScoreBar value={garment.formality / 5} />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-paper/70 px-2.5 py-2">
                  <div className="text-[10.5px] leading-tight text-muted">
                    Your size
                    <div className="text-[12px] font-medium text-ink">
                      {advice.size}
                      <span className="ml-1.5 text-[10px] font-normal text-muted">
                        {advice.deltaCm > 0 ? `+${advice.deltaCm.toFixed(0)} cm` : `${advice.deltaCm.toFixed(0)} cm`} ease
                      </span>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${
                      advice.returnRisk === "low"
                        ? "bg-forest/10 text-forest"
                        : advice.returnRisk === "medium"
                          ? "bg-accent/10 text-accent"
                          : "bg-ink/10 text-ink"
                    }`}
                  >
                    {advice.returnRisk} risk
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className={isPicked ? "btn-ghost flex-1" : "btn-primary flex-1"}
                    onClick={() => pick(garment.id)}
                  >
                    {isPicked ? (
                      <>
                        <Icon name="check" size={13} /> In the look
                      </>
                    ) : (
                      "Add to look"
                    )}
                  </button>
                  <Link href="/" className="rounded-full border border-line px-3 py-2 text-[11.5px] text-muted hover:text-ink">
                    Studio
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section id="body" className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5 shadow-card md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <Label>Fit profile</Label>
            <h2 className="mt-1.5 text-[16px] font-medium">Your measurements</h2>
          </div>
          <p className="max-w-[420px] text-[11px] leading-relaxed text-muted">
            Used only for size advice in this browser. Nothing is sent to Clothsy — the try-on API never
            sees these numbers.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {(
            [
              ["height", "Height", "cm"],
              ["weight", "Weight", "kg"],
              ["chest", "Chest", "cm"],
              ["waist", "Waist", "cm"],
              ["hip", "Hip", "cm"],
            ] as const
          ).map(([key, label, unit]) => (
            <label key={key} className="block">
              <span className="label mb-1 block">{label}</span>
              <div className="flex items-center rounded-lg border border-line bg-paper px-2.5">
                <input
                  type="number"
                  value={body[key]}
                  min={0}
                  onChange={(event) => setBody({ [key]: Number(event.target.value) })}
                  className="w-full bg-transparent py-2 text-[13px] outline-none"
                />
                <span className="text-[10.5px] text-muted">{unit}</span>
              </div>
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Label>How you like things to fit</Label>
          <div className="flex gap-1.5">
            {(["slim", "regular", "relaxed"] as const).map((fit) => (
              <button
                key={fit}
                type="button"
                className="chip capitalize"
                data-active={body.fitPreference === fit}
                onClick={() => setBody({ fitPreference: fit })}
              >
                {fit}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
