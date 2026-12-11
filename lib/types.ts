export type Category = "top" | "bottom" | "outer";

export type Pattern = "solid" | "cable" | "stripe" | "check";

export type Colour = {
  name: string;
  hex: string;
};

export type SizeRow = {
  size: string;
  /** Garment measurements in centimetres, taken flat and doubled. */
  chest: number;
  waist: number;
  hip: number;
  length: number;
};

export type Garment = {
  id: string;
  name: string;
  line: string;
  category: Category;
  image: string;
  price: number;
  colour: Colour;
  pattern: Pattern;
  /** 1 (linen) – 5 (heavy wool). */
  warmth: number;
  /** 1 (loungewear) – 5 (black tie). */
  formality: number;
  material: string;
  care: string;
  /** What the piece is cut like, used by the size guide. */
  cut: "slim" | "regular" | "relaxed";
  sizeChart: SizeRow[];
  /** Shown on the product card as a one-liner from the studio team. */
  note: string;
};

export type Occasion = "office" | "weekend" | "date" | "travel" | "evening";

export type StylePreference = "minimal" | "classic" | "bold";

export type StylingBrief = {
  occasion: Occasion;
  /** Degrees Celsius. */
  temperature: number;
  style: StylePreference;
};

export type Outfit = {
  items: Garment[];
  score: number;
  warmth: number;
  formality: number;
  reasons: string[];
};

export type BodyProfile = {
  height: number;
  weight: number;
  chest: number;
  waist: number;
  hip: number;
  shoe?: number;
  fitPreference: "slim" | "regular" | "relaxed";
};

export type SizeAdvice = {
  garmentId: string;
  size: string;
  confidence: "high" | "medium" | "low";
  returnRisk: "low" | "medium" | "high";
  notes: string[];
  /** Positive means the garment is roomier than the ideal ease. */
  deltaCm: number;
};

export type TryOnFrame = {
  step: number;
  garmentId: string;
  garmentName: string;
  imageUrl: string;
  /** True when the frame came from the demo renderer, not Clothsy. */
  simulated: boolean;
  credits: number;
  latencyMs: number;
  tryOnId?: string;
};

export type RunStage = "idle" | "preparing" | "composing" | "done" | "failed" | "cancelled";

export type RunState = {
  stage: RunStage;
  frames: TryOnFrame[];
  /** Index of the slot currently being rendered, -1 when nothing runs. */
  activeStep: number;
  error?: string;
  errorCode?: string;
  startedAt?: number;
  finishedAt?: number;
};

export type SavedLook = {
  id: string;
  name: string;
  createdAt: number;
  brief: StylingBrief;
  items: Garment[];
  frames: TryOnFrame[];
  simulated: boolean;
};

export type ApiMode = {
  mode: "live" | "demo";
  keyConfigured: boolean;
  creditsUsed: number;
  creditsSavedByCache: number;
  tryOns: number;
  failures: number;
};
