import { easeFor, recommendSize } from "./fit";
import type { BodyProfile, Category, Garment, SizeRow } from "./types";

/**
 * The return-risk score explains itself here. `explainFit` writes the three
 * inputs the score is actually built from — the measurements, the ease against
 * the band a cut expects, and the layer chain — using the live numbers from the
 * same `fit.ts` functions that produced the verdict. Pure and deterministic, so
 * the panel can be tested without a browser and the copy can never drift away
 * from the maths printed underneath it.
 *
 * Only qualitative statements belong in here: no projected reduction, no
 * percentage, nothing that would need a return-rate study behind it.
 */

const MEASURE: Record<Category, "chest" | "waist"> = {
  top: "chest",
  bottom: "waist",
  outer: "chest",
};

const LABEL: Record<Category, string> = { top: "Top", bottom: "Bottom", outer: "Outer" };

/** The chain order the studio weaves in (top → bottom → outer). */
export const CHAIN: Category[] = ["top", "bottom", "outer"];

const RISK_WORD = { low: "low", medium: "medium", high: "high" } as const;

const IMPACT = {
  en: "Fit and size mismatch is the main reason online fashion orders come back. FitWeave pairs three-layer chaining with an explainable return-risk score to raise purchase confidence and cut the round trip of return logistics.",
  ko: "온라인 패션 커머스에서 반품의 주원인은 사이즈와 핏 불일치입니다. FitWeave는 3단 레이어 체이닝과 설명 가능한 반품 위험 점수를 결합해 구매 확신을 높이고 왕복 반품 물류 손실을 줄입니다.",
} as const;

export type ExplainedPiece = {
  garment: Garment;
  size: string;
  bodyCm: number;
  garmentCm: number;
  /** Garment minus body, positive when the piece is roomier. */
  ease: number;
  band: { min: number; max: number };
  /** How far the ease falls outside the band, 0 when it sits inside. */
  outsideCm: number;
  returnRisk: "low" | "medium" | "high";
};

export type FitExplanation = {
  pieces: ExplainedPiece[];
  overall: "low" | "medium" | "high";
  lines: { label: string; text: string }[];
  impact: { en: string; ko: string };
};

function signed(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return "0 cm";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} cm`;
}

/** One piece, with the numbers that decided its size and its risk. */
export function explainPiece(garment: Garment, body: BodyProfile): ExplainedPiece | null {
  const advice = recommendSize(garment, body);
  const row: SizeRow | undefined = garment.sizeChart.find((entry) => entry.size === advice.size);
  if (!row) return null;

  const measure = MEASURE[garment.category];
  const bodyCm = measure === "waist" ? body.waist : body.chest;
  const garmentCm = row[measure];
  const band = easeFor(garment, body);
  const ease = garmentCm - bodyCm;
  const outsideCm = ease < band.min ? band.min - ease : ease > band.max ? ease - band.max : 0;

  return {
    garment,
    size: advice.size,
    bodyCm,
    garmentCm,
    ease,
    band,
    outsideCm,
    returnRisk: advice.returnRisk,
  };
}

function measurementLine(pieces: ExplainedPiece[]): string {
  const top = pieces.find((piece) => piece.garment.category === "top");
  const bottom = pieces.find((piece) => piece.garment.category === "bottom");
  const phrase = (piece: ExplainedPiece) =>
    `${LABEL[piece.garment.category]} ${piece.garment.name} ${piece.size} — ${MEASURE[piece.garment.category]} ${piece.garmentCm} cm garment vs your ${piece.bodyCm} cm (${signed(piece.ease)})`;

  if (top && bottom) return `${phrase(top)}. ${phrase(bottom)}.`;
  if (top || bottom) return `Only one of the two is picked, so there is nothing to compare it with: ${phrase((top ?? bottom)!)}.`;
  return "No top or bottom is picked, so there is no measurement gap to compare yet.";
}

function easeLine(pieces: ExplainedPiece[]): string {
  if (!pieces.length) return "No piece is picked, so no ease band is checked.";

  const listed = pieces
    .map(
      (piece) =>
        `${piece.garment.category} ${signed(piece.ease)} in its ${piece.band.min}–${piece.band.max} cm band`,
    )
    .join(", ");
  const outside = [...pieces].sort((a, b) => b.outsideCm - a.outsideCm)[0];

  if (outside.outsideCm > 0) {
    return `Ease per piece: ${listed}. ${outside.garment.name} is ${Math.round(outside.outsideCm)} cm outside the band this cut is drafted for — that is what lifts the score.`;
  }
  return `Ease per piece: ${listed}. Every piece sits inside its band, so ease adds nothing to the risk.`;
}

function layerLine(pieces: ExplainedPiece[], overall: "low" | "medium" | "high"): string {
  const present = CHAIN.map((category) => pieces.find((piece) => piece.garment.category === category)).filter(
    (piece): piece is ExplainedPiece => Boolean(piece),
  );
  const verdict = `The worst piece decides the verdict: ${RISK_WORD[overall]}.`;

  if (!present.length) return "Nothing is picked, so there is no chain to check.";
  if (present.length === 1) {
    return `One layer in the chain (${present[0].garment.name}). A second piece is where layering room starts to matter. ${verdict}`;
  }

  const top = present.find((piece) => piece.garment.category === "top");
  const outer = present.find((piece) => piece.garment.category === "outer");
  const order = present.map((piece) => piece.garment.category).join(" → ");

  if (top && outer) {
    const room = outer.garmentCm - top.garmentCm;
    const stack =
      room >= 0
        ? `The ${outer.garment.name} (${outer.size}) leaves ${Math.round(room)} cm of chest room over the ${top.garment.name} (${top.size}), so the coat stacks on the knit instead of pulling.`
        : `The ${outer.garment.name} (${outer.size}) has ${Math.round(Math.abs(room))} cm less chest room than the ${top.garment.name} (${top.size}), so this pair would pull — take the outer a size up or drop it.`;
    return `${present.length} layers woven in order ${order}. ${stack} ${verdict}`;
  }

  return `${present.length} layers in order ${order} — no outer layer, so the chain stops at the top. ${verdict}`;
}

export function explainFit(garments: Garment[], body: BodyProfile): FitExplanation {
  const pieces = garments
    .map((garment) => explainPiece(garment, body))
    .filter((piece): piece is ExplainedPiece => Boolean(piece));

  const overall = pieces.reduce<"low" | "medium" | "high">(
    (acc, piece) =>
      piece.returnRisk === "high" ? "high" : piece.returnRisk === "medium" && acc !== "high" ? "medium" : acc,
    "low",
  );

  return {
    pieces,
    overall,
    lines: [
      { label: "Measurements", text: measurementLine(pieces) },
      { label: "Ease", text: easeLine(pieces) },
      { label: "Layers", text: layerLine(pieces, overall) },
    ],
    impact: IMPACT,
  };
}
