import { describe, expect, it } from "vitest";
import { rankProducts } from "./rank";

describe("rankProducts", () => {
  const items = [
    { productId: "a", originalRank: 1 },
    { productId: "b", originalRank: 2 },
    { productId: "c", originalRank: 3 },
  ];

  it("produces identical rankings for identical inputs across repeated calls", () => {
    const scores = { a: { score: 80, coverage: 1 }, b: { score: 60, coverage: 1 }, c: { score: 90, coverage: 1 } };
    const first = rankProducts(items, scores);
    const second = rankProducts(items, scores);
    expect(second).toEqual(first);
  });

  it("orders strictly by score, independent of original rank", () => {
    const scores = { a: { score: 80, coverage: 1 }, b: { score: 60, coverage: 1 }, c: { score: 90, coverage: 1 } };
    const ranked = rankProducts(items, scores);
    expect(ranked.map((r) => r.productId)).toEqual(["c", "a", "b"]);
  });

  it("tie-breaks equal scores by original rank, then by productId", () => {
    const scores = { a: { score: 70, coverage: 1 }, b: { score: 70, coverage: 1 }, c: { score: 70, coverage: 1 } };
    const ranked = rankProducts(items, scores);
    // All tied on score -> falls back to originalRank (1, 2, 3) -> a, b, c
    expect(ranked.map((r) => r.productId)).toEqual(["a", "b", "c"]);
  });

  it("falls back to the neutral midpoint, never 0, for a product with no score entry", () => {
    const ranked = rankProducts(items, { a: { score: 10, coverage: 1 } });
    const b = ranked.find((r) => r.productId === "b")!;
    expect(b.score).toBe(50);
  });
});
