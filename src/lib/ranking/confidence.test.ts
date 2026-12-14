import { describe, expect, it } from "vitest";
import { computeConfidence } from "./confidence";
import { testCategory, testSources } from "./__fixtures__/syntheticCategory";
import type { DimensionScore, EvidenceObservation } from "../../data/ranking/types";

const now = new Date("2026-06-01");

function obs(partial: Partial<EvidenceObservation> & Pick<EvidenceObservation, "id" | "sourceId">): EvidenceObservation {
  return {
    productId: "prod-a",
    dimensionId: "perf",
    kind: "rating",
    value: 70,
    polarity: "positive",
    publishedDate: "2026-05-01",
    retrievedDate: "2026-05-02",
    verificationStatus: "verified",
    ...partial,
  };
}

describe("computeConfidence", () => {
  it("is calculated independently of the product's score — a low score can carry high confidence", () => {
    const dimensionScores: DimensionScore[] = [
      { dimensionId: "perf", score: 10, coverage: 1, observationIds: ["o1", "o2"] },
      { dimensionId: "reliability", score: 10, coverage: 1, observationIds: ["o3", "o4"] },
      { dimensionId: "value", score: 10, coverage: 1, observationIds: [] },
    ];
    const observations = [
      obs({ id: "o1", sourceId: "src-independent-review" }),
      obs({ id: "o2", sourceId: "src-customer-feedback" }),
      obs({ id: "o3", sourceId: "src-independent-review", dimensionId: "reliability" }),
      obs({ id: "o4", sourceId: "src-customer-feedback", dimensionId: "reliability" }),
    ];
    const result = computeConfidence(dimensionScores, observations, testSources, testCategory, "prod-a", now);
    // Low product score, but broad independent coverage -> should not read as Limited.
    expect(result.level).not.toBe("Limited");
  });

  it("gives a thinly-evidenced product a lower confidence level than a well-evidenced one", () => {
    const thin: DimensionScore[] = [
      { dimensionId: "perf", score: 70, coverage: 0.1, observationIds: ["o1"] },
      { dimensionId: "reliability", score: 70, coverage: 0.1, observationIds: [] },
      { dimensionId: "value", score: 70, coverage: 0.1, observationIds: [] },
    ];
    const rich: DimensionScore[] = [
      { dimensionId: "perf", score: 70, coverage: 1, observationIds: ["o1", "o2"] },
      { dimensionId: "reliability", score: 70, coverage: 1, observationIds: ["o3", "o4"] },
      { dimensionId: "value", score: 70, coverage: 1, observationIds: [] },
    ];
    const observations = [
      obs({ id: "o1", sourceId: "src-independent-review" }),
      obs({ id: "o2", sourceId: "src-customer-feedback" }),
      obs({ id: "o3", sourceId: "src-independent-review", dimensionId: "reliability" }),
      obs({ id: "o4", sourceId: "src-customer-feedback", dimensionId: "reliability" }),
    ];
    const thinResult = computeConfidence(thin, observations, testSources, testCategory, "prod-a", now);
    const richResult = computeConfidence(rich, observations, testSources, testCategory, "prod-a", now);
    const order = { Limited: 0, Moderate: 1, High: 2 };
    expect(order[thinResult.level]).toBeLessThan(order[richResult.level]);
  });

  it("does not let a duplicated/syndicated observation count as extra independent coverage", () => {
    const dimensionScores: DimensionScore[] = [
      { dimensionId: "perf", score: 70, coverage: 1, observationIds: ["o1", "o2"] },
      { dimensionId: "reliability", score: 70, coverage: 1, observationIds: [] },
      { dimensionId: "value", score: 70, coverage: 1, observationIds: [] },
    ];
    const singleSource = [obs({ id: "o1", sourceId: "src-independent-review" })];
    const duplicatedSource = [
      obs({ id: "o1", sourceId: "src-independent-review", duplicationGroupId: "g1" }),
      obs({ id: "o2", sourceId: "src-derivative-copy", duplicationGroupId: "g1" }),
    ];
    const singleResult = computeConfidence(dimensionScores, singleSource, testSources, testCategory, "prod-a", now);
    const duplicatedResult = computeConfidence(dimensionScores, duplicatedSource, testSources, testCategory, "prod-a", now);
    expect(duplicatedResult.factors.sourceDiversity).toBe(singleResult.factors.sourceDiversity);
  });
});
