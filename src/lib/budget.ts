export interface Bracket {
  id: string;
  label: string;
  min: number;
  max: number | null;
}

// Based on the actual catalogue (lowest product is ~£40, the top automatic
// watches push past £2,000) rather than assuming every guide sits inside the
// original £200-£2,000 brief range.
export const BRACKETS: Bracket[] = [
  { id: "under-200", label: "Under £200", min: 0, max: 199 },
  { id: "200-400", label: "£200 – £400", min: 200, max: 400 },
  { id: "400-800", label: "£400 – £800", min: 400, max: 800 },
  { id: "800-1400", label: "£800 – £1,400", min: 800, max: 1400 },
  { id: "1400-2000", label: "£1,400 – £2,000", min: 1400, max: 2000 },
  { id: "2000-plus", label: "£2,000+", min: 2000, max: null },
];

export function parseMinPrice(priceRange: string): number {
  const match = priceRange.match(/\d[\d,]*/);
  return match ? parseInt(match[0].replace(/,/g, ""), 10) : 0;
}

// All the numbers in a "£150–£180"-style range, in order. Used where a
// midpoint better represents the price than just the floor (e.g. the ranking
// engine's value-for-money calculation, which needs one representative price
// per product while still being able to reason about the range's width).
export function parsePriceRange(priceRange: string): { min: number; max: number; mid: number } {
  const matches = priceRange.match(/\d[\d,]*/g) ?? [];
  const numbers = matches.map((m) => parseInt(m.replace(/,/g, ""), 10));
  const min = numbers[0] ?? 0;
  const max = numbers[numbers.length - 1] ?? min;
  return { min, max, mid: (min + max) / 2 };
}

export function guideMinPrice(items: { priceRange: string }[]): number {
  if (items.length === 0) return 0;
  return Math.min(...items.map((i) => parseMinPrice(i.priceRange)));
}

export function bracketFor(price: number): Bracket {
  return BRACKETS.find((b) => price >= b.min && (b.max === null || price <= b.max)) ?? BRACKETS[BRACKETS.length - 1];
}
