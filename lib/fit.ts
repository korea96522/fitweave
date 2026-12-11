import type { BodyProfile, Category, Garment, SizeAdvice, SizeRow } from "./types";

/**
 * Ideal garment-minus-body ease, in centimetres, per category and cut. These
 * are the numbers a fitter would use a tape measure for; they make the size
 * advice checkable rather than a guess.
 */
const EASE: Record<Category, { min: number; max: number }> = {
  top: { min: 6, max: 12 },
  bottom: { min: 2, max: 7 },
  outer: { min: 10, max: 18 },
};

const CUT_SHIFT = { slim: -2, regular: 0, relaxed: 2 } as const;

export const DEFAULT_BODY: BodyProfile = {
  height: 178,
  weight: 72,
  chest: 100,
  waist: 84,
  hip: 98,
  shoe: 275,
  fitPreference: "regular",
};

function bodyMeasure(body: BodyProfile, category: Category): number {
  if (category === "bottom") return body.waist;
  return body.chest;
}

function garmentMeasure(row: SizeRow, category: Category): number {
  if (category === "bottom") return row.waist;
  return row.chest;
}

export function easeFor(garment: Garment, body: BodyProfile): { min: number; max: number } {
  const base = EASE[garment.category];
  const shift = CUT_SHIFT[garment.cut] + CUT_SHIFT[body.fitPreference];
  return { min: base.min + shift, max: base.max + shift };
}

function distanceOutside(value: number, min: number, max: number): number {
  if (value < min) return min - value;
  if (value > max) return value - max;
  return 0;
}

export function recommendSize(garment: Garment, body: BodyProfile): SizeAdvice {
  const band = easeFor(garment, body);
  const measured = bodyMeasure(body, garment.category);
  const options = garment.sizeChart.map((row) => {
    const ease = garmentMeasure(row, garment.category) - measured;
    const penalty = distanceOutside(ease, band.min, band.max);
    return { row, ease, penalty };
  });

  options.sort((a, b) => {
    if (a.penalty !== b.penalty) return a.penalty - b.penalty;
    // When equally good, take the roomier one: a slightly loose fit is easier
    // to live with than a seam that pulls.
    return b.ease - a.ease;
  });

  const best = options[0];
  const confidence: SizeAdvice["confidence"] =
    best.penalty === 0 ? "high" : best.penalty <= 3 ? "medium" : "low";

  const snug = best.ease < band.min - 6;
  const loose = best.ease > band.max + 6;
  const returnRisk: SizeAdvice["returnRisk"] =
    best.penalty > 6 || snug ? "high" : best.penalty > 2 || loose ? "medium" : "low";

  const measureName = garment.category === "bottom" ? "Waist" : "Chest";
  const notes: string[] = [
    `${measureName}: ${garmentMeasure(best.row, garment.category)} cm garment vs ${measured} cm you → ${best.ease > 0 ? "+" : ""}${best.ease.toFixed(0)} cm ease (${band.min}–${band.max} cm ideal for a ${garment.cut} cut)`,
    `Length: ${best.row.length} cm — ${garment.category === "bottom" ? "hem to waistband" : "shoulder to hem"}`,
  ];
  if (best.penalty === 0) {
    notes.push(`Cut true to size for a ${body.fitPreference} fit`);
  } else if (snug) {
    notes.push("Your measurements sit between sizes — take the size up for comfort");
  } else if (loose) {
    notes.push("This one runs generous; the smaller size may look cleaner");
  } else {
    notes.push("Close to your ideal ease — expect a near-tailored fit");
  }

  return {
    garmentId: garment.id,
    size: best.row.size,
    confidence,
    returnRisk,
    notes,
    deltaCm: best.ease,
  };
}

export type LookFit = {
  advice: SizeAdvice[];
  overall: "low" | "medium" | "high";
  headline: string;
};

/**
 * The shopper-facing verdict for a whole look: the worst item decides the
 * headline, because one badly fitting piece is what causes the return.
 */
export function fitLook(garments: Garment[], body: BodyProfile): LookFit {
  const advice = garments.map((g) => recommendSize(g, body));
  const worst = advice.reduce<SizeAdvice["returnRisk"]>(
    (acc, a) =>
      a.returnRisk === "high" ? "high" : a.returnRisk === "medium" && acc !== "high" ? "medium" : acc,
    "low",
  );
  const headline =
    worst === "low"
      ? "Size it once, keep it."
      : worst === "medium"
        ? "One piece is between sizes."
        : "Check the fit before you buy.";
  return { advice, overall: worst, headline };
}

export function formatProfile(body: BodyProfile): string {
  return `${body.height} cm · ${body.weight} kg · chest ${body.chest} · waist ${body.waist} · hip ${body.hip}`;
}
