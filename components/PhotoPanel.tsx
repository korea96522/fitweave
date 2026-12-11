"use client";

import { useRef, useState } from "react";
import { useStudio } from "./StudioProvider";
import { Icon, Label } from "./ui";

const TIPS = [
  "Full length, head to toe in frame",
  "One adult, facing the camera",
  "Even light, plain wall behind you",
  "JPEG or PNG, under 4 MB",
];

export function PhotoPanel() {
  const { photo, photoBusy, choosePhoto, removePhoto, consent, setConsent, error } = useStudio();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card md:p-5">
      <div className="mb-3 flex items-center justify-between">
        <Label>01 — Your photo</Label>
        {photo ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="rounded-full px-2 py-1 text-[11.5px] text-muted hover:text-ink"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => void removePhoto()}
              className="rounded-full px-2 py-1 text-[11.5px] text-muted hover:text-ink"
            >
              Remove
            </button>
          </div>
        ) : null}
      </div>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void choosePhoto(file);
          event.target.value = "";
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) void choosePhoto(file);
        }}
        className={`relative aspect-[3/4] overflow-hidden rounded-xl border ${
          dragging ? "border-accent bg-sand/60" : "border-line bg-paper"
        }`}
      >
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.dataUrl}
              alt="The shopper photo used for try-on"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-ink/60 to-transparent px-3 pb-2.5 pt-8 text-[10.5px] text-paper/90">
              <span className="truncate">{photo.fileName}</span>
              <span className="flex items-center gap-1">
                <Icon name="lock" size={11} /> on this device
              </span>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="paper-grid flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 bg-surface">
              {photoBusy ? <span className="animate-pulse text-accent">•</span> : <Icon name="upload" size={18} />}
            </span>
            <span className="text-[13.5px] font-medium">Add a full-length photo</span>
            <span className="max-w-[240px] text-[11.5px] leading-relaxed text-muted">
              Drag it here or browse. It stays in this browser and is only sent to Clothsy when you
              run a try-on.
            </span>
          </button>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-line/80 bg-paper/60 p-3">
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-ink"
          />
          <span className="text-[11.5px] leading-relaxed text-muted">
            I&apos;m 18 or over and this photo is mine, or the person in it agreed to an AI try-on.
            No minors, no one else&apos;s photo.
          </span>
        </label>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {TIPS.map((tip) => (
          <li key={tip} className="flex items-start gap-1.5 text-[11px] leading-snug text-muted">
            <Icon name="check" size={11} className="mt-[2px] shrink-0 text-forest" />
            {tip}
          </li>
        ))}
      </ul>

      {error ? (
        <p className="mt-3 rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-[11.5px] leading-relaxed text-accent">
          {error}
        </p>
      ) : null}
    </section>
  );
}
