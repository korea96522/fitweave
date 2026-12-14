/**
 * Engine tests — no framework, no mocks: the stylist and fit engines are pure
 * functions, so plain assertions are enough. Run with `npm test`.
 */
import { GARMENTS, garmentById } from "../lib/garments";
import { buildOutfits, judgeColourPair, scoreOutfit, targetWarmth } from "../lib/stylist";
import { DEFAULT_BODY, fitLook, recommendSize } from "../lib/fit";
import { CHAIN, explainFit } from "../lib/explain";
import type { Garment, StylingBrief } from "../lib/types";

let passed = 0;
const failures: string[] = [];

function assert(condition: boolean, name: string, detail?: string) {
  if (condition) {
    passed += 1;
    return;
  }
  failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
}

function near(a: number, b: number, tolerance = 0.001) {
  return Math.abs(a - b) <= tolerance;
}

function items(ids: string[]): Garment[] {
  return ids.map((id) => {
    const garment = garmentById(id);
    if (!garment) throw new Error(`unknown garment ${id}`);
    return garment;
  });
}

/* ---------------------------------------------------------------- stylist -- */

const office: StylingBrief = { occasion: "office", temperature: 6, style: "classic" };
const heatwave: StylingBrief = { occasion: "weekend", temperature: 28, style: "minimal" };
const freezing: StylingBrief = { occasion: "weekend", temperature: -2, style: "bold" };
const evening: StylingBrief = { occasion: "evening", temperature: 18, style: "classic" };

const runs = [office, heatwave, freezing, evening];
for (const brief of runs) {
  const first = buildOutfits(GARMENTS, brief, 3);
  const second = buildOutfits(GARMENTS, brief, 3);
  assert(first.length === 3, `${brief.occasion}: returns three looks`);
  assert(
    first.map((o) => o.items.map((i) => i.id).join("+")).join("|") ===
      second.map((o) => o.items.map((i) => i.id).join("+")).join("|"),
    `${brief.occasion}: ranking is deterministic`,
  );
  assert(
    first.every((outfit) => outfit.score >= 0 && outfit.score <= 1),
    `${brief.occasion}: scores stay in 0..1`,
  );
  assert(
    first.every((outfit) => {
      const categories = outfit.items.map((item) => item.category);
      return (
        categories.includes("top") &&
        categories.includes("bottom") &&
        new Set(categories).size === categories.length
      );
    }),
    `${brief.occasion}: every look has one top and one bottom, no duplicates`,
  );
  assert(
    first[0].score >= first[first.length - 1].score,
    `${brief.occasion}: looks are sorted best first`,
  );
}

assert(
  near(targetWarmth(26), 1) && near(targetWarmth(2), 5) && near(targetWarmth(-20), 5),
  "target warmth maps temperature to the 1–5 band and clamps",
);

const cold = buildOutfits(GARMENTS, freezing, 1)[0];
assert(cold.warmth >= 3.4, "sub-zero brief picks a warm look", `warmth ${cold.warmth.toFixed(2)}`);

const warm = buildOutfits(GARMENTS, heatwave, 1)[0];
assert(warm.warmth <= 3, "28°C brief keeps the look light", `warmth ${warm.warmth.toFixed(2)}`);
assert(!warm.items.some((item) => item.category === "outer"), "28°C brief drops the outer layer");

const sharp = buildOutfits(GARMENTS, office, 1)[0];
const casual = buildOutfits(GARMENTS, { ...office, occasion: "weekend" }, 1)[0];
assert(
  sharp.formality > casual.formality + 0.5,
  "office brief ranks a sharper look than the weekend brief",
  `${sharp.formality.toFixed(2)} vs ${casual.formality.toFixed(2)}`,
);

const ivoryCamel = judgeColourPair(garmentById("sweater-ivory")!, garmentById("coat-camel")!);
assert(ivoryCamel.score >= 0.85, "ivory + camel read as a neutral pairing", ivoryCamel.label);
const navyCamel = judgeColourPair(garmentById("turtleneck-navy")!, garmentById("coat-camel")!);
assert(
  navyCamel.score < ivoryCamel.score,
  "a strong colour against camel scores below a neutral pairing",
  `${navyCamel.label} ${navyCamel.score.toFixed(2)} < ${ivoryCamel.score.toFixed(2)}`,
);
const oliveJacket = judgeColourPair(garmentById("jacket-olive")!, garmentById("jeans-black")!);
assert(oliveJacket.score >= 0.78, "olive + black stay wearable", oliveJacket.label);

const twoPatterns: Garment[] = [
  { ...garmentById("sweater-ivory")!, id: "test-cable-top", pattern: "cable" },
  { ...garmentById("skirt-ecru")!, id: "test-check-bottom", pattern: "check" },
];
const onePattern: Garment[] = [
  { ...garmentById("sweater-ivory")!, id: "test-cable-top", pattern: "cable" },
  { ...garmentById("skirt-ecru")!, id: "test-plain-bottom", pattern: "solid" },
];
assert(
  scoreOutfit(twoPatterns, office).score < scoreOutfit(onePattern, office).score,
  "two patterns are penalised against one",
);

const reasons = scoreOutfit(items(["sweater-ivory", "trousers-charcoal", "coat-camel"]), office).reasons;
assert(reasons.length >= 3 && reasons.every((reason) => reason.length > 10), "each look explains itself");

/* -------------------------------------------------------------------- fit -- */

const sweater = garmentById("sweater-ivory")!;
const sweaterAdvice = recommendSize(sweater, DEFAULT_BODY);
assert(sweaterAdvice.size === "M", "sweater in M for a 100 cm chest", `got ${sweaterAdvice.size}`);
assert(sweaterAdvice.confidence === "high", "sweater advice is high confidence");
assert(sweaterAdvice.returnRisk === "low", "sweater is a low return risk");
assert(sweaterAdvice.notes.length >= 2, "size advice explains the maths");

const coat = garmentById("coat-camel")!;
const coatAdvice = recommendSize(coat, DEFAULT_BODY);
assert(coatAdvice.size === "M", "coat in M for a 100 cm chest (roomy cut)", `got ${coatAdvice.size}`);

const trousers = garmentById("trousers-charcoal")!;
const trouserAdvice = recommendSize(trousers, DEFAULT_BODY);
assert(
  trouserAdvice.size === "L",
  "relaxed trousers in L for an 84 cm waist (needs 4–9 cm ease)",
  `got ${trouserAdvice.size} at ${trouserAdvice.deltaCm.toFixed(0)} cm ease`,
);
assert(trouserAdvice.returnRisk === "low", "trousers are a low return risk");

const tallAndBroad = { ...DEFAULT_BODY, chest: 118, waist: 98, fitPreference: "relaxed" as const };
const broadAdvice = recommendSize(sweater, tallAndBroad);
assert(broadAdvice.size !== "M", "a bigger body moves the recommended size", `got ${broadAdvice.size}`);

const narrow = { ...DEFAULT_BODY, chest: 88, waist: 70, fitPreference: "slim" as const };
const narrowAdvice = recommendSize(sweater, narrow);
assert(narrowAdvice.size === "S", "a smaller body moves down a size", `got ${narrowAdvice.size}`);

const look = fitLook(items(["sweater-ivory", "trousers-charcoal", "coat-camel"]), DEFAULT_BODY);
assert(look.advice.length === 3, "fit advice covers every piece");
assert(
  ["low", "medium", "high"].includes(look.overall) && look.headline.length > 5,
  "look-level fit verdict is produced",
);

/* ---------------------------------------------------------------- explain -- */

const fullLook = items(["sweater-ivory", "trousers-charcoal", "coat-camel"]);
const explanation = explainFit(fullLook, DEFAULT_BODY);

assert(explanation.lines.length === 3, "the explain panel prints exactly three inputs");
assert(
  explanation.lines.map((line) => line.label).join("|") === "Measurements|Ease|Layers",
  "the three inputs are measurements, ease and layers",
);
assert(
  explanation.lines[0].text.includes("110 cm garment vs your 100 cm") &&
    explanation.lines[0].text.includes("+10 cm"),
  "the measurement line quotes the real chest gap",
  explanation.lines[0].text,
);
assert(
  explanation.lines[0].text.includes("88 cm garment vs your 84 cm") &&
    explanation.lines[0].text.includes("+4 cm"),
  "the measurement line quotes the real waist gap",
  explanation.lines[0].text,
);
assert(
  explanation.lines[1].text.includes("8–14 cm band") &&
    explanation.lines[1].text.includes("12–20 cm band"),
  "the ease line quotes each cut's ideal band",
  explanation.lines[1].text,
);
assert(
  explanation.lines[1].text.includes("adds nothing to the risk"),
  "a look inside every band reports no ease penalty",
  explanation.lines[1].text,
);
assert(
  explanation.lines[2].text.includes("3 layers") &&
    explanation.lines[2].text.includes("8 cm of chest room"),
  "the layer line measures the coat's room over the knit",
  explanation.lines[2].text,
);
assert(
  explanation.lines.every((line) => !line.text.includes("%")) &&
    !explanation.impact.en.includes("%") &&
    !explanation.impact.ko.includes("%"),
  "nothing in the panel invents a return-rate percentage",
);
assert(
  explanation.impact.ko ===
    "온라인 패션 커머스에서 반품의 주원인은 사이즈와 핏 불일치입니다. FitWeave는 3단 레이어 체이닝과 설명 가능한 반품 위험 점수를 결합해 구매 확신을 높이고 왕복 반품 물류 손실을 줄입니다.",
  "the impact statement is the agreed sentence, word for word",
);
assert(CHAIN.join("|") === "top|bottom|outer", "the explained chain matches the weave order");
assert(
  explanation.pieces.every(
    (piece) => piece.returnRisk === recommendSize(piece.garment, DEFAULT_BODY).returnRisk,
  ),
  "every explained piece carries the same risk the fit engine returns",
);

const smaller = explainFit(fullLook, { ...DEFAULT_BODY, chest: 92, waist: 76 });
assert(
  smaller.lines[0].text !== explanation.lines[0].text &&
    smaller.pieces.some((piece) => piece.bodyCm === 92 || piece.bodyCm === 76),
  "the panel follows a changed body profile",
  smaller.lines[0].text,
);

const tightCoat: Garment = {
  ...garmentById("coat-camel")!,
  id: "test-tight-coat",
  sizeChart: [{ size: "S", chest: 96, waist: 96, hip: 100, length: 100 }],
};
const tight = explainFit([garmentById("sweater-ivory")!, tightCoat], DEFAULT_BODY);
assert(
  tight.pieces.find((piece) => piece.garment.category === "outer")!.outsideCm > 0 &&
    tight.lines[1].text.includes("outside the band"),
  "a coat outside its band is reported as the thing lifting the score",
  tight.lines[1].text,
);
assert(
  tight.lines[2].text.includes("less chest room"),
  "a coat that cannot fit over the knit is called out in the layer line",
  tight.lines[2].text,
);

const topOnly = explainFit([garmentById("sweater-ivory")!], DEFAULT_BODY);
assert(
  topOnly.lines[0].text.includes("Only one of the two") && topOnly.lines[2].text.includes("One layer"),
  "a single-piece look degrades gracefully instead of inventing a comparison",
);
assert(explainFit([], DEFAULT_BODY).lines.length === 3, "an empty look still renders three honest lines");

/* ----------------------------------------------------------------- report -- */

if (failures.length) {
  console.error(`\n✗ ${failures.length} failing, ${passed} passing\n`);
  for (const failure of failures) console.error(`  · ${failure}`);
  process.exit(1);
}

console.log(`✓ ${passed} assertions passed — stylist, colour harmony, fit and size advice`);
