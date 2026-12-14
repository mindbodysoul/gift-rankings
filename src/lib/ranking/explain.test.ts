import { describe, expect, it } from "vitest";
import { explainRanking } from "./explain";
import { testCategory } from "./__fixtures__/syntheticCategory";
import type { ConfidenceResult, DimensionScore } from "../../data/ranking/types";

const confidence: ConfidenceResult = {
  level: "Moderate",
  explanation: "test",
  factors: { coverage: 0.6, sourceDiversity: 0.5, agreement: 0.5, recency: 0.6 },
};

describe("explainRanking", () => {
  it("cites only evidence ids that were actually supplied — never fabricates a source", () => {
    const dimensionScores: DimensionScore[] = [
      { dimensionId: "perf", score: 80, coverage: 1, observationIds: ["real-1", "real-2"] },
      { dimensionId: "reliability", score: 40, coverage: 1, observationIds: ["real-3"] },
      { dimensionId: "value", score: 60, coverage: 1, observationIds: [] },
    ];
    const explanation = explainRanking(
      "prod-a",
      3,
      1,
      dimensionScores,
      testCategory.presets[1].weights, // best-reliability
      testCategory.defaultWeights,
      confidence,
      "2026-06-01"
    );
    expect(explanation.supportingEvidenceIds.sort()).toEqual(["real-1", "real-2", "real-3"]);
  });

  it("computes rank movement as the difference between original and personalised rank", () => {
    const dimensionScores: DimensionScore[] = [{ dimensionId: "perf", score: 80, coverage: 1, observationIds: [] }];
    const explanation = explainRanking("prod-a", 5, 2, dimensionScores, testCategory.defaultWeights, testCategory.defaultWeights, confidence, "2026-06-01");
    expect(explanation.rankMovement).toBe(3); // moved up 3 places
  });

  it("ranks top factors by the real magnitude of their contribution delta", () => {
    const dimensionScores: DimensionScore[] = [
      { dimensionId: "perf", score: 100, coverage: 1, observationIds: [] },
      { dimensionId: "reliability", score: 10, coverage: 1, observationIds: [] },
      { dimensionId: "value", score: 50, coverage: 1, observationIds: [] },
    ];
    const explanation = explainRanking(
      "prod-a",
      2,
      1,
      dimensionScores,
      { perf: 0.9, reliability: 0.05, value: 0.05 },
      testCategory.defaultWeights,
      confidence,
      "2026-06-01"
    );
    expect(explanation.topFactors[0].dimensionId).toBe("perf");
  });
});
