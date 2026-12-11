"use client";

import { useEffect, useRef } from "react";
import { ComposePanel } from "@/components/ComposePanel";
import { PhotoPanel } from "@/components/PhotoPanel";
import { ResultView } from "@/components/ResultView";
import { RunView } from "@/components/RunView";
import { useStudio } from "@/components/StudioProvider";
import { Icon, Label } from "@/components/ui";

const HOW = [
  {
    step: "01",
    title: "One photo, once",
    body: "Add a full-length photo. It stays in your browser — the API only sees it when a try-on runs, as an image id that expires in 24 hours.",
  },
  {
    step: "02",
    title: "A stylist, not a slot machine",
    body: "Warmth, formality, colour and pattern are scored against the occasion and the weather. Every suggestion comes with its reasons.",
  },
  {
    step: "03",
    title: "Layered, not stitched",
    body: "Each garment is placed on the result of the last one, so the coat sits over the knit, not beside it. One chain, one look.",
  },
];

export default function StudioPage() {
  const { run, mode, selectedItems } = useStudio();
  const runRef = useRef<HTMLDivElement>(null);
  const active = run.stage !== "idle";

  useEffect(() => {
    if (run.stage === "preparing") {
      runRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [run.stage]);

  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-10 md:px-8">
      {mode?.mode === "demo" ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-accent/25 bg-accent/[0.04] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-accent">
          <span className="font-medium">Demo mode</span>
          <span className="text-muted">
            No <code className="text-ink">CLOTHSY_API_KEY</code> is configured, so each step returns a
            pre-rendered frame of the same three-step chain. Add a key to{" "}
            <code className="text-ink">.env.local</code> and the identical UI runs live try-ons, 1 credit
            per finished result.
          </span>
        </div>
      ) : null}

      <section className="grid gap-8 border-b border-line py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-line bg-surface px-3 py-1 text-[10.5px] uppercase tracking-[0.14em] text-muted">
              HackTheFashion Global &apos;26
            </span>
            <span className="rounded-full border border-line bg-surface px-3 py-1 text-[10.5px] uppercase tracking-[0.14em] text-muted">
              Clothsy AI try-on
            </span>
            {mode?.mode === "demo" ? (
              <span className="rounded-full border border-accent/30 bg-accent/5 px-3 py-1 text-[10.5px] uppercase tracking-[0.14em] text-accent">
                demo renders · no key needed
              </span>
            ) : null}
          </div>
          <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.95] tracking-tightest">
            See the whole look.
            <br />
            <span className="italic text-accent">On you.</span>
          </h1>
          <p className="mt-5 max-w-[540px] text-[14px] leading-relaxed text-muted">
            Online shopping shows a garment on a stranger. FitWeave puts a complete outfit on your own
            photo — one garment at a time, in layer order — then tells you how each piece will fit
            before you pay for the return.
          </p>
        </div>

        <div className="space-y-3 lg:pb-2">
          <p className="text-[11px] leading-relaxed text-muted">
            Built for the <span className="text-ink">Styling &amp; Wardrobe</span> track. Three tracks
            in one experience: outfit composition, layered try-on, and fit guidance.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {["Full outfit", "Chained try-on", "Size advice", "Wardrobe memory"].map((tag) => (
              <span key={tag} className="chip">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 py-6 sm:grid-cols-3">
        {HOW.map((item) => (
          <div key={item.step} className="rounded-xl border border-line bg-surface/60 p-4">
            <div className="label mb-2">{item.step}</div>
            <h2 className="mb-1 text-[13px] font-medium">{item.title}</h2>
            <p className="text-[11.5px] leading-relaxed text-muted">{item.body}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 pb-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        <div className="space-y-3 lg:sticky lg:top-20">
          <PhotoPanel />
          <div className="rounded-xl border border-line bg-surface/50 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5">
              <Icon name="lock" size={12} className="text-muted" />
              <Label>How your photo is handled</Label>
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted">
              Your photo never touches a FitWeave server: it lives in this browser. When you run a
              try-on, the server uploads it to Clothsy, uses it, and the image id expires after 24
              hours. Result links expire too — download the ones you want to keep.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <ComposePanel />

          {active ? (
            <div ref={runRef} className="scroll-mt-20">
              {run.stage === "done" ? <ResultView /> : <RunView />}
            </div>
          ) : (
            <section className="rounded-2xl border border-dashed border-line bg-surface/40 p-5">
              <Label>03 — Weave</Label>
              <p className="mt-2 max-w-[520px] text-[12px] leading-relaxed text-muted">
                Pick a look and press <span className="text-ink">Try it on</span>. The studio places
                {selectedItems.length ? ` your ${selectedItems.length} pieces` : " your pieces"} one after
                another — each result becomes the person image for the next garment — and keeps the whole
                chain in one place so you can compare, size and save it.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10.5px] text-muted">
                {["uploads cached 24h", "1 credit per finished try-on", "retries never double-bill"].map((item) => (
                  <span key={item} className="rounded-full border border-line px-2.5 py-1">
                    {item}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <Label>Under the hood</Label>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-medium">A chain, not a wrapper</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Every step calls <code className="text-ink">POST /tryons/sync</code> with content-hashed
              idempotency keys, then falls back to polling when the sync wait runs out. The next step
              feeds the previous <code className="text-ink">resultUrl</code> back in as its person image.
            </p>
          </article>
          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-medium">A stylist you can audit</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Warmth, formality and colour harmony are scored from garment attributes, not guessed by a
              model. The same brief always returns the same ranking — it is unit-tested.
            </p>
          </article>
          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-medium">Fit before the parcel</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Flat measurements are compared with your body and an ideal ease band per cut, producing a
              size, a confidence level and a return-risk score for every piece in the look.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
