"use client";

import { useMemo, useState } from "react";
import { GARMENTS, OCCASIONS, STYLES } from "@/lib/garments";
import type { Category, Garment, Outfit } from "@/lib/types";
import { useStudio } from "./StudioProvider";
import { Icon, Label, ScoreBar } from "./ui";

const CATEGORY_LABEL: Record<Category, string> = {
  top: "Top",
  bottom: "Bottom",
  outer: "Outer layer",
};

const ORDER: Category[] = ["top", "bottom", "outer"];

function weatherWord(temperature: number): string {
  if (temperature <= 0) return "sub-zero";
  if (temperature <= 6) return "coat weather";
  if (temperature <= 12) return "jacket weather";
  if (temperature <= 18) return "light layers";
  if (temperature <= 24) return "shirt weather";
  return "high summer";
}

export function ComposePanel() {
  const {
    brief,
    setBrief,
    selection,
    pick,
    clearSlot,
    clearAll,
    suggestions,
    applyOutfit,
    selectedItems,
    start,
    run,
    photo,
    consent,
    mode,
  } = useStudio();
  const [sheet, setSheet] = useState<Category | null>(null);

  const busy = run.stage === "preparing" || run.stage === "composing";
  const total = selectedItems.length;
  const ready = Boolean(photo) && consent && total > 0 && !busy;

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card md:p-5">
      <div className="mb-4 flex items-center justify-between">
        <Label>02 — Compose</Label>
        <button
          type="button"
          onClick={clearAll}
          className="text-[11.5px] text-muted underline decoration-line underline-offset-4 hover:text-ink"
        >
          Clear
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <Label className="mb-2">Occasion</Label>
          <div className="flex flex-wrap gap-1.5">
            {OCCASIONS.map((occasion) => (
              <button
                key={occasion.id}
                type="button"
                className="chip"
                data-active={brief.occasion === occasion.id}
                onClick={() => setBrief({ occasion: occasion.id })}
                title={occasion.hint}
              >
                {occasion.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <Label>Outside</Label>
            <span className="text-[11.5px] text-muted">
              <span className="font-medium text-ink">{brief.temperature}°C</span> · {weatherWord(brief.temperature)}
            </span>
          </div>
          <input
            type="range"
            min={-5}
            max={30}
            step={1}
            value={brief.temperature}
            onChange={(event) => setBrief({ temperature: Number(event.target.value) })}
            className="w-full"
            aria-label="Outside temperature"
          />
        </div>

        <div>
          <Label className="mb-2">Style</Label>
          <div className="flex flex-wrap gap-1.5">
            {STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className="chip"
                data-active={brief.style === style.id}
                onClick={() => setBrief({ style: style.id })}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-paper/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium">
              <Icon name="spark" size={13} className="text-accent" /> Styled for this brief
            </span>
            <span className="text-[10px] uppercase tracking-[0.14em] text-muted">ranked</span>
          </div>
          <div className="space-y-1.5">
            {suggestions.map((outfit, index) => (
              <SuggestionRow
                key={outfit.items.map((item) => item.id).join("-")}
                outfit={outfit}
                rank={index}
                onApply={() => applyOutfit(outfit)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {ORDER.map((category) => {
            const garment = selectedItems.find((item) => item.category === category);
            return (
              <SlotRow
                key={category}
                category={category}
                garment={garment}
                onChange={() => setSheet(category)}
                onClear={() => clearSlot(category)}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-line pt-3">
          <div className="text-[11px] leading-tight text-muted">
            <div>{total} {total === 1 ? "step" : "steps"} · weaves in one pass</div>
            <div className="text-ink">
              {mode?.mode === "live" ? `${total} credits (1 per finished try-on)` : "Demo mode · 0 credits"}
            </div>
          </div>
          <button type="button" className="btn-primary" disabled={!ready} onClick={() => void start()}>
            {busy ? "Weaving" : run.stage === "done" ? "Weave again" : "Try it on"}
            <Icon name="arrow" size={14} />
          </button>
        </div>
        {!photo ? (
          <p className="text-[11px] text-muted">Add a photo on the left to unlock the studio.</p>
        ) : !consent ? (
          <p className="text-[11px] text-muted">Tick the consent box under your photo to continue.</p>
        ) : null}
      </div>

      {sheet ? (
        <GarmentSheet
          category={sheet}
          selectedId={selection[sheet]}
          onClose={() => setSheet(null)}
          onPick={(garment) => {
            pick(garment.id);
            setSheet(null);
          }}
        />
      ) : null}
    </section>
  );
}

function SuggestionRow({
  outfit,
  rank,
  onApply,
}: {
  outfit: Outfit;
  rank: number;
  onApply: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onApply}
      className="group flex w-full items-center gap-2.5 rounded-lg border border-transparent bg-surface/60 p-1.5 text-left transition hover:border-line hover:bg-surface"
    >
      <div className="flex -space-x-2">
        {outfit.items.map((item) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={item.id}
            src={item.image}
            alt={item.name}
            className="h-9 w-9 rounded-md border border-line object-cover"
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[11.5px] font-medium">
            {rank === 0 ? "Top pick" : `Option ${rank + 1}`}
          </span>
          <span className="text-[10px] text-muted">{Math.round(outfit.score * 100)}/100</span>
        </div>
        <p className="truncate text-[10.5px] text-muted">{outfit.reasons[0]}</p>
        <div className="mt-1">
          <ScoreBar value={outfit.score} tone={rank === 0 ? "accent" : "ink"} />
        </div>
      </div>
      <span className="shrink-0 text-[10.5px] text-muted group-hover:text-ink">Wear</span>
    </button>
  );
}

function SlotRow({
  category,
  garment,
  onChange,
  onClear,
}: {
  category: Category;
  garment?: Garment;
  onChange: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line/80 bg-surface px-2.5 py-2">
      {garment ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={garment.image}
          alt={garment.name}
          className="h-11 w-11 rounded-lg border border-line object-cover"
        />
      ) : (
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-line text-muted">
          <Icon name="hanger" size={15} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-[0.14em] text-muted">{CATEGORY_LABEL[category]}</div>
        <div className="truncate text-[12.5px]">
          {garment ? garment.name : <span className="text-muted">Not set</span>}
        </div>
      </div>
      <button type="button" onClick={onChange} className="rounded-full px-2 py-1 text-[11.5px] text-ink hover:bg-paper">
        {garment ? "Change" : "Add"}
      </button>
      {garment ? (
        <button
          type="button"
          onClick={onClear}
          aria-label={`Remove ${garment.name}`}
          className="rounded-full p-1 text-muted hover:text-ink"
        >
          <Icon name="close" size={13} />
        </button>
      ) : null}
    </div>
  );
}

function GarmentSheet({
  category,
  selectedId,
  onPick,
  onClose,
}: {
  category: Category;
  selectedId?: string;
  onPick: (garment: Garment) => void;
  onClose: () => void;
}) {
  const options = useMemo(
    () => GARMENTS.filter((garment) => garment.category === category),
    [category],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-paper p-5 shadow-lift sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <Label>Pick a {CATEGORY_LABEL[category].toLowerCase()}</Label>
            <p className="mt-1 text-[11.5px] text-muted">
              {options.length} pieces in the studio closet · try-on works best with one garment per photo
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-muted hover:text-ink">
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {options.map((garment) => (
            <button
              key={garment.id}
              type="button"
              onClick={() => onPick(garment)}
              className={`group overflow-hidden rounded-xl border text-left transition ${
                selectedId === garment.id ? "border-ink" : "border-line hover:border-ink/40"
              }`}
            >
              <div className="aspect-square overflow-hidden bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={garment.image}
                  alt={garment.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="space-y-0.5 bg-surface p-2.5">
                <div className="text-[12px] font-medium leading-tight">{garment.name}</div>
                <div className="text-[10.5px] text-muted">
                  {garment.colour.name} · ${garment.price}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
