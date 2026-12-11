import { OCCASIONS } from "./garments";
import type { Garment, Outfit, StylingBrief } from "./types";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Cold weather wants more warmth, so the target runs from 1 at 26 °C to 5 at
 * 2 °C and is clamped outside that band. It is intentionally simple: the
 * stylist is a transparent ranker, not a black box, so every recommendation
 * can be explained back to the shopper.
 */
export function targetWarmth(temperature: number): number {
  return clamp(1 + (26 - temperature) * (4 / 24), 1, 5);
}

export function targetFormality(brief: StylingBrief): number {
  const occasion = OCCASIONS.find((o) => o.id === brief.occasion) ?? OCCASIONS[0];
  const nudge =
    brief.style === "bold" ? -0.3 : brief.style === "classic" ? 0.2 : 0;
  return clamp(occasion.formality + nudge, 1, 5);
}

type Hsl = { h: number; s: number; l: number };

export function hexToHsl(hex: string): Hsl {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

/**
 * Near-white and near-black count as neutrals however saturated their maths
 * says they are: ivory and ecru behave like neutrals on a body, which is what
 * matters for whether two pieces fight.
 */
function isNeutral(colour: Hsl): boolean {
  return colour.s < 0.2 || colour.l > 0.85 || colour.l < 0.16;
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export type ColourVerdict = {
  score: number;
  label: string;
};

/**
 * Neutral + neutral is the safest pairing; a neutral against a colour always
 * works; two colours need to sit close on the wheel or agree on depth.
 */
export function judgeColourPair(a: Garment, b: Garment): ColourVerdict {
  const ca = hexToHsl(a.colour.hex);
  const cb = hexToHsl(b.colour.hex);
  const neutralA = isNeutral(ca);
  const neutralB = isNeutral(cb);

  if (neutralA && neutralB) {
    const contrast = Math.abs(ca.l - cb.l);
    return {
      score: clamp(0.78 + contrast * 0.6, 0.78, 1),
      label: contrast > 0.18 ? "Tonal neutrals with depth" : "Quiet tonal neutrals",
    };
  }
  if (neutralA || neutralB) {
    return { score: 0.94, label: "One colour, one neutral" };
  }

  const distance = hueDistance(ca.h, cb.h);
  if (distance <= 40) {
    return { score: 0.9, label: "Analogous colours" };
  }
  if (distance >= 150) {
    return { score: 0.82, label: "Complementary contrast" };
  }
  return { score: 0.58, label: "Two colours competing" };
}

export function outfitWarmth(items: Garment[]): number {
  const top = items.find((i) => i.category === "top");
  const bottom = items.find((i) => i.category === "bottom");
  const outer = items.find((i) => i.category === "outer");
  if (outer) {
    return (
      (top?.warmth ?? 2) * 0.38 +
      (bottom?.warmth ?? 2) * 0.3 +
      outer.warmth * 0.32
    );
  }
  return (top?.warmth ?? 2) * 0.55 + (bottom?.warmth ?? 2) * 0.45;
}

export function outfitFormality(items: Garment[]): number {
  const weights: Record<string, number> = {
    top: 0.45,
    bottom: 0.4,
    outer: 0.15,
  };
  let total = 0;
  let weight = 0;
  for (const item of items) {
    const w = weights[item.category] ?? 0;
    total += item.formality * w;
    weight += w;
  }
  return weight === 0 ? 0 : total / weight;
}

function styleAffinity(items: Garment[], brief: StylingBrief): number {
  const patterns = items.filter((i) => i.pattern !== "solid").length;
  const colours = items.filter((i) => !isNeutral(hexToHsl(i.colour.hex))).length;
  if (brief.style === "minimal") {
    return clamp(1 - patterns * 0.25 - colours * 0.2, 0.2, 1);
  }
  if (brief.style === "bold") {
    return clamp(0.6 + patterns * 0.2 + colours * 0.15, 0.4, 1);
  }
  return clamp(0.85 - Math.abs(patterns - 1) * 0.1, 0.5, 1);
}

function combinations(closet: Garment[]): Garment[][] {
  const tops = closet.filter((g) => g.category === "top");
  const bottoms = closet.filter((g) => g.category === "bottom");
  const outers = closet.filter((g) => g.category === "outer");
  const result: Garment[][] = [];
  for (const top of tops) {
    for (const bottom of bottoms) {
      result.push([top, bottom]);
      for (const outer of outers) result.push([top, bottom, outer]);
    }
    // A look built around only a top (e.g. a dress-like idea) is not offered:
    // FitWeave always composes a top and a bottom so the try-on chain is valid.
  }
  return result;
}

function describeWarmth(items: Garment[], brief: StylingBrief): string {
  const warmth = outfitWarmth(items);
  const target = targetWarmth(brief.temperature);
  const gap = warmth - target;
  if (Math.abs(gap) <= 0.4) {
    return `Warmth ${warmth.toFixed(1)}/5 — right for ${brief.temperature}°C`;
  }
  return gap > 0
    ? `Warmth ${warmth.toFixed(1)}/5 — a touch warm for ${brief.temperature}°C`
    : `Warmth ${warmth.toFixed(1)}/5 — take a layer for ${brief.temperature}°C`;
}

function describeFormality(items: Garment[], brief: StylingBrief): string {
  const formality = outfitFormality(items);
  const target = targetFormality(brief);
  if (Math.abs(formality - target) <= 0.5) {
    return `Formality ${formality.toFixed(1)}/5 — matches ${brief.occasion}`;
  }
  return formality > target
    ? `Formality ${formality.toFixed(1)}/5 — sharper than ${brief.occasion} needs`
    : `Formality ${formality.toFixed(1)}/5 — more relaxed than ${brief.occasion} needs`;
}

export function scoreOutfit(items: Garment[], brief: StylingBrief): Outfit {
  const warmthTarget = targetWarmth(brief.temperature);
  const formalityTarget = targetFormality(brief);
  const warmth = outfitWarmth(items);
  const formality = outfitFormality(items);

  const warmthFit = 1 - Math.abs(warmth - warmthTarget) / 4;
  const formalityFit = 1 - Math.abs(formality - formalityTarget) / 4;

  const pairs: [Garment, Garment][] = [];
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) pairs.push([items[i], items[j]]);
  }
  const colour = pairs.reduce((sum, [a, b]) => sum + judgeColourPair(a, b).score, 0) / Math.max(1, pairs.length);
  const affinity = styleAffinity(items, brief);

  const patterns = items.filter((i) => i.pattern !== "solid").length;
  const patternPenalty = patterns > 1 ? 0.12 : 0;

  const score = clamp(
    0.34 * warmthFit +
      0.28 * formalityFit +
      0.26 * colour +
      0.12 * affinity -
      patternPenalty,
    0,
    1,
  );

  const bestPair = pairs
    .map(([a, b]) => ({ verdict: judgeColourPair(a, b), a, b }))
    .sort((x, y) => y.verdict.score - x.verdict.score)[0];

  const reasons = [
    describeWarmth(items, brief),
    describeFormality(items, brief),
    bestPair
      ? `${bestPair.verdict.label}: ${bestPair.a.colour.name} + ${bestPair.b.colour.name}`
      : "Single piece",
  ];
  if (patterns > 1) reasons.push("Two patterns — hard to wear on a Monday");

  return {
    items,
    score: Number(score.toFixed(4)),
    warmth,
    formality,
    reasons,
  };
}

/**
 * Ranks every top/bottom/outer combination in the closet and returns the best
 * `limit` looks. Ties break on the sorted garment ids so the same brief always
 * produces the same order — important for testing and for the UI not to shuffle
 * under the shopper's finger.
 */
export function buildOutfits(closet: Garment[], brief: StylingBrief, limit = 3): Outfit[] {
  const scored = combinations(closet).map((items) => scoreOutfit(items, brief));
  const key = (items: Garment[]) =>
    items
      .map((i) => i.id)
      .sort()
      .join("+");

  const seen = new Set<string>();
  const unique = scored.filter((outfit) => {
    const k = key(outfit.items);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  unique.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return key(a.items).localeCompare(key(b.items));
  });

  return unique.slice(0, limit);
}
