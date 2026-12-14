import { describe, expect, it } from "vitest";
import { checkRankStability } from "./sensitivity";
import { testCategory } from "./__fixtures__/syntheticCategory";
import type { DimensionScore } from "../../data/ranking/types";

describe("checkRankStability", () => {
  const items = [
    { productId: "a", originalRank: 1 },
    { productId: "b", originalRank: 2 },
  ];

  it("flags products whose order swaps under a small weight perturbation", () => {
    // Exactly tied at the baseline weights (0.5*70+0.3*20+0.2*60 ==
    // 0.5*40+0.3*70+0.2*60 == 53), but via very different dimension
    // profiles — a wins on performance, b wins on reliability. A small
    // nudge toward reliability should be enough to flip the order.
    const dimensionScoresByProduct: Record<string, DimensionScore[]> = {
      a: [
        { dimensionId: "perf", score: 70, coverage: 1, observationIds: [] },
        { dimensionId: "reliability", score: 20, coverage: 1, observationIds: [] },
        { dimensionId: "value", score: 60, coverage: 1, observationIds: [] },
      ],
      b: [
        { dimensionId: "perf", score: 40, coverage: 1, observationIds: [] },
        { dimensionId: "reliability", score: 70, coverage: 1, observationIds: [] },
        { dimensionId: "value", score: 60, coverage: 1, observationIds: [] },
      ],
    };
    const result = checkRankStability(items, dimensionScoresByProduct, testCategory.defaultWeights, testCategory);
    expect(result.unstableProductIds.length).toBeGreaterThan(0);
  });

  it("does not flag a clear, decisive win under small perturbations", () => {
    const dimensionScoresByProduct: Record<string, DimensionScore[]> = {
      a: [
        { dimensionId: "perf", score: 95, coverage: 1, observationIds: [] },
        { dimensionId: "reliability", score: 95, coverage: 1, observationIds: [] },
        { dimensionId: "value", score: 95, coverage: 1, observationIds: [] },
      ],
      b: [
        { dimensionId: "perf", score: 5, coverage: 1, observationIds: [] },
        { dimensionId: "reliability", score: 5, coverage: 1, observationIds: [] },
        { dimensionId: "value", score: 5, coverage: 1, observationIds: [] },
      ],
    };
    const result = checkRankStability(items, dimensionScoresByProduct, testCategory.defaultWeights, testCategory);
    expect(result.unstableProductIds).toEqual([]);
  });
});
