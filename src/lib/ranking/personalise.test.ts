import { describe, expect, it } from "vitest";
import { combinePersonalisedScore } from "./personalise";
import { testCategory } from "./__fixtures__/syntheticCategory";
import type { DimensionScore } from "../../data/ranking/types";

describe("combinePersonalisedScore", () => {
  const dimensionScores: DimensionScore[] = [
    { dimensionId: "perf", score: 90, coverage: 1, observationIds: ["o1"] },
    { dimensionId: "reliability", score: 30, coverage: 1, observationIds: ["o2"] },
    { dimensionId: "value", score: 50, coverage: 1, observationIds: ["o3"] },
  ];

  it("shifts the score toward a dimension when its weight increases", () => {
    const overall = combinePersonalisedScore(dimensionScores, { perf: 0.5, reliability: 0.3, value: 0.2 }, testCategory);
    const reliabilityHeavy = combinePersonalisedScore(dimensionScores, { perf: 0.2, reliability: 0.7, value: 0.1 }, testCategory);
    // perf is high (90), reliability is low (30) for this product — weighting
    // toward reliability must pull its combined score down, logically.
    expect(reliabilityHeavy.score).toBeLessThan(overall.score);
  });

  it("excludes a dimension below its minimum evidence requirement and redistributes weight", () => {
    const thinDimensionScores: DimensionScore[] = [
      { dimensionId: "perf", score: 90, coverage: 0.05, observationIds: [] }, // below testCategory's 0.3 requirement
      { dimensionId: "reliability", score: 30, coverage: 1, observationIds: ["o2"] },
      { dimensionId: "value", score: 50, coverage: 1, observationIds: ["o3"] },
    ];
    const result = combinePersonalisedScore(thinDimensionScores, { perf: 0.5, reliability: 0.3, value: 0.2 }, testCategory);
    expect(result.excludedDimensions).toContain("perf");
    // With perf excluded, the score is driven entirely by reliability/value, not perf's 90.
    expect(result.score).toBeLessThan(90);
  });

  it("returns the neutral midpoint with zero coverage when nothing is eligible, never a fabricated score", () => {
    const allThin: DimensionScore[] = [
      { dimensionId: "perf", score: 95, coverage: 0, observationIds: [] },
      { dimensionId: "reliability", score: 5, coverage: 0, observationIds: [] },
      { dimensionId: "value", score: 50, coverage: 0, observationIds: [] },
    ];
    const result = combinePersonalisedScore(allThin, { perf: 0.5, reliability: 0.3, value: 0.2 }, {
      ...testCategory,
      minEvidenceRequirements: { perf: 0.5, reliability: 0.5, value: 0.5 },
    });
    expect(result.score).toBe(50);
    expect(result.coverage).toBe(0);
  });
});
