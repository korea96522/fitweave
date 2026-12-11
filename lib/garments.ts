import type { Garment, Occasion, StylePreference } from "./types";

/**
 * A deliberately small capsule wardrobe. Every piece carries the attributes the
 * stylist reasons over (warmth, formality, colour, pattern) and the flat
 * measurements the size guide needs, so the two engines work on real data
 * instead of made-up copy.
 */
export const GARMENTS: Garment[] = [
  {
    id: "sweater-ivory",
    name: "Ivory Cable Knit",
    line: "Studio Knits",
    category: "top",
    image: "/garments/sweater-ivory.jpg",
    price: 118,
    colour: { name: "Ivory", hex: "#EDE6D8" },
    pattern: "cable",
    warmth: 4,
    formality: 2,
    material: "70% lambswool, 30% recycled nylon",
    care: "Hand wash cold, dry flat",
    cut: "relaxed",
    note: "The one that makes a whole outfit look considered.",
    sizeChart: [
      { size: "S", chest: 104, waist: 100, hip: 104, length: 64 },
      { size: "M", chest: 110, waist: 106, hip: 110, length: 66 },
      { size: "L", chest: 116, waist: 112, hip: 116, length: 68 },
      { size: "XL", chest: 124, waist: 120, hip: 124, length: 70 },
    ],
  },
  {
    id: "turtleneck-navy",
    name: "Navy Fine Gauge Turtleneck",
    line: "Studio Knits",
    category: "top",
    image: "/garments/turtleneck-navy.jpg",
    price: 96,
    colour: { name: "Navy", hex: "#232B3A" },
    pattern: "solid",
    warmth: 3,
    formality: 3,
    material: "100% extra-fine merino",
    care: "Hand wash cold, dry flat",
    cut: "slim",
    note: "Thin enough to sit under a coat without bulk.",
    sizeChart: [
      { size: "S", chest: 96, waist: 90, hip: 98, length: 62 },
      { size: "M", chest: 102, waist: 96, hip: 104, length: 64 },
      { size: "L", chest: 108, waist: 102, hip: 110, length: 66 },
      { size: "XL", chest: 116, waist: 110, hip: 118, length: 68 },
    ],
  },
  {
    id: "shirt-white",
    name: "Poplin Shirt",
    line: "Everyday",
    category: "top",
    image: "/garments/shirt-white.jpg",
    price: 84,
    colour: { name: "Optic white", hex: "#F4F1EA" },
    pattern: "solid",
    warmth: 2,
    formality: 4,
    material: "Organic cotton poplin",
    care: "Machine wash 30°, warm iron",
    cut: "regular",
    note: "Tuck it in, roll the cuff, done.",
    sizeChart: [
      { size: "S", chest: 104, waist: 102, hip: 104, length: 72 },
      { size: "M", chest: 110, waist: 108, hip: 110, length: 74 },
      { size: "L", chest: 116, waist: 114, hip: 116, length: 76 },
      { size: "XL", chest: 124, waist: 122, hip: 124, length: 78 },
    ],
  },
  {
    id: "trousers-charcoal",
    name: "Charcoal Wide-Leg Trouser",
    line: "Tailoring",
    category: "bottom",
    image: "/garments/trousers-charcoal.jpg",
    price: 142,
    colour: { name: "Charcoal", hex: "#3D3B3A" },
    pattern: "solid",
    warmth: 4,
    formality: 4,
    material: "Wool-blend flannel",
    care: "Dry clean",
    cut: "relaxed",
    note: "A crease that survives a full day of meetings.",
    sizeChart: [
      { size: "S", chest: 0, waist: 76, hip: 96, length: 104 },
      { size: "M", chest: 0, waist: 82, hip: 102, length: 106 },
      { size: "L", chest: 0, waist: 88, hip: 108, length: 108 },
      { size: "XL", chest: 0, waist: 96, hip: 116, length: 110 },
    ],
  },
  {
    id: "jeans-black",
    name: "Black Straight Denim",
    line: "Everyday",
    category: "bottom",
    image: "/garments/jeans-black.jpg",
    price: 108,
    colour: { name: "Washed black", hex: "#23211F" },
    pattern: "solid",
    warmth: 3,
    formality: 2,
    material: "13 oz rigid cotton denim",
    care: "Machine wash cold, inside out",
    cut: "regular",
    note: "Stiff at first, then yours.",
    sizeChart: [
      { size: "S", chest: 0, waist: 74, hip: 94, length: 102 },
      { size: "M", chest: 0, waist: 80, hip: 100, length: 104 },
      { size: "L", chest: 0, waist: 86, hip: 106, length: 106 },
      { size: "XL", chest: 0, waist: 94, hip: 114, length: 108 },
    ],
  },
  {
    id: "skirt-ecru",
    name: "Ecru Pleated Skirt",
    line: "Tailoring",
    category: "bottom",
    image: "/garments/skirt-ecru.jpg",
    price: 126,
    colour: { name: "Ecru", hex: "#E8DCC8" },
    pattern: "solid",
    warmth: 2,
    formality: 3,
    material: "Recycled wool crepe",
    care: "Dry clean",
    cut: "regular",
    note: "Moves well in photographs.",
    sizeChart: [
      { size: "S", chest: 0, waist: 68, hip: 96, length: 78 },
      { size: "M", chest: 0, waist: 74, hip: 102, length: 79 },
      { size: "L", chest: 0, waist: 80, hip: 108, length: 80 },
      { size: "XL", chest: 0, waist: 88, hip: 116, length: 81 },
    ],
  },
  {
    id: "coat-camel",
    name: "Camel Wool Coat",
    line: "Tailoring",
    category: "outer",
    image: "/garments/coat-camel.jpg",
    price: 298,
    colour: { name: "Camel", hex: "#B4895E" },
    pattern: "solid",
    warmth: 5,
    formality: 4,
    material: "80% wool, 20% cashmere",
    care: "Dry clean",
    cut: "relaxed",
    note: "Runs roomy so it layers over a knit.",
    sizeChart: [
      { size: "S", chest: 112, waist: 112, hip: 118, length: 100 },
      { size: "M", chest: 118, waist: 118, hip: 124, length: 102 },
      { size: "L", chest: 124, waist: 124, hip: 130, length: 104 },
      { size: "XL", chest: 132, waist: 132, hip: 138, length: 106 },
    ],
  },
  {
    id: "jacket-olive",
    name: "Olive Quilted Liner",
    line: "Field Notes",
    category: "outer",
    image: "/garments/jacket-olive.jpg",
    price: 164,
    colour: { name: "Olive", hex: "#4C5340" },
    pattern: "solid",
    warmth: 4,
    formality: 2,
    material: "Recycled ripstop, recycled fill",
    care: "Machine wash cold, tumble low",
    cut: "regular",
    note: "Warm enough for 6°C, light enough to carry.",
    sizeChart: [
      { size: "S", chest: 108, waist: 108, hip: 112, length: 66 },
      { size: "M", chest: 114, waist: 114, hip: 118, length: 68 },
      { size: "L", chest: 120, waist: 120, hip: 124, length: 70 },
      { size: "XL", chest: 128, waist: 128, hip: 132, length: 72 },
    ],
  },
];

export const OCCASIONS: { id: Occasion; label: string; hint: string; formality: number }[] = [
  { id: "office", label: "Office", hint: "Meetings, desk, after-work", formality: 4 },
  { id: "weekend", label: "Weekend", hint: "Market, walk, coffee", formality: 2 },
  { id: "date", label: "Date", hint: "Dinner, gallery, drinks", formality: 3.5 },
  { id: "travel", label: "Travel", hint: "Airport to check-in", formality: 2.5 },
  { id: "evening", label: "Evening", hint: "Dress code, no jacket", formality: 4.6 },
];

export const STYLES: { id: StylePreference; label: string }[] = [
  { id: "minimal", label: "Minimal" },
  { id: "classic", label: "Classic" },
  { id: "bold", label: "Bold" },
];

export function garmentById(id: string): Garment | undefined {
  return GARMENTS.find((g) => g.id === id);
}

export function itemsById(ids: string[]): Garment[] {
  return ids
    .map((id) => garmentById(id))
    .filter((g): g is Garment => Boolean(g));
}
