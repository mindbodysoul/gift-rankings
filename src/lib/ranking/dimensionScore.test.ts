import { describe, expect, it } from "vitest";
import { computeDimensionScores, computeValueDimension } from "./dimensionScore";
import { testCategory, testSources } from "./__fixtures__/syntheticCategory";
import type { EvidenceObservation } from "../../data/ranking/types";

const now = new Date("2026-06-01");
const perf = testCategory.dimensions.find((d) => d.id === "perf")!;
const value = testCategory.dimensions.find((d) => d.id === "value")!;

function obs(partial: Partial<EvidenceObservation> & Pick<EvidenceObservation, "id" | "productId" | "value">): EvidenceObservation {
  return {
    sourceId: "src-independent-review",
    dimensionId: "perf",
    kind: "rating",
    polarity: "positive",
    publishedDate: "2026-05-01",
    retrievedDate: "2026-05-02",
    verificationStatus: "verified",
    ...partial,
  };
}

describe("computeDimensionScores", () => {
  it("gives a product with no eligible evidence the neutral midpoint, never zero", () => {
    const observations = [obs({ id: "o1", productId: "prod-a", value: 90 })];
    const scores = computeDimensionScores(["prod-a", "prod-b"], perf, observations, testSources, testCategory, now);
    expect(scores["prod-b"].score).toBe(50);
    expect(scores["prod-b"].coverage).toBe(0);
  });

  it("normalises the product with the highest raw value to the top of the range", () => {
    const observations = [
      obs({ id: "o1", productId: "prod-a", value: 40 }),
      obs({ id: "o2", productId: "prod-b", value: 90 }),
    ];
    const scores = computeDimensionScores(["prod-a", "prod-b"], perf, observations, testSources, testCategory, now);
    expect(scores["prod-b"].score).toBeGreaterThan(scores["prod-a"].score);
  });

  it("is deterministic for identical inputs", () => {
    const observations = [obs({ id: "o1", productId: "prod-a", value: 60 }), obs({ id: "o2", productId: "prod-b", value: 80 })];
    const first = computeDimensionScores(["prod-a", "prod-b"], perf, observations, testSources, testCategory, now);
    const second = computeDimensionScores(["prod-a", "prod-b"], perf, observations, testSources, testCategory, now);
    expect(second).toEqual(first);
  });

  it("scores a lower raw measurement higher when the dimension is lower-is-better (e.g. wattage)", () => {
    const energyDimension = { ...perf, id: "energy", measurementDirection: "lower-is-better" as const };
    const categoryWithEnergy = { ...testCategory, sourceCredibility: { ...testCategory.sourceCredibility, editorial_review: { ...testCategory.sourceCredibility.editorial_review, energy: 0.8 } } };
    const observations = [
      obs({ id: "o1", productId: "frugal", dimensionId: "energy", value: 1200, kind: "measurement", polarity: "neutral" }),
      obs({ id: "o2", productId: "thirsty", dimensionId: "energy", value: 2800, kind: "measurement", polarity: "neutral" }),
    ];
    const scores = computeDimensionScores(["frugal", "thirsty"], energyDimension, observations, testSources, categoryWithEnergy, now);
    expect(scores.frugal.score).toBeGreaterThan(scores.thirsty.score);
  });
});

describe("computeValueDimension", () => {
  it("favours strong performance at a lower price over the same performance at a higher price", () => {
    const otherScoresByProduct = {
      cheap: [{ dimensionId: "perf", score: 70, coverage: 1, observationIds: [] }],
      expensive: [{ dimensionId: "perf", score: 70, coverage: 1, observationIds: [] }],
    };
    const prices = { cheap: 100, expensive: 300 };
    const result = computeValueDimension(["cheap", "expensive"], otherScoresByProduct, prices, value);
    expect(result.cheap.score).toBeGreaterThan(result.expensive.score);
  });

  it("never favours the cheapest option when its underlying performance is worse", () => {
    const otherScoresByProduct = {
      cheapButWeak: [{ dimensionId: "perf", score: 20, coverage: 1, observationIds: [] }],
      pricierButStrong: [{ dimensionId: "perf", score: 95, coverage: 1, observationIds: [] }],
    };
    const prices = { cheapButWeak: 50, pricierButStrong: 60 };
    const result = computeValueDimension(["cheapButWeak", "pricierButStrong"], otherScoresByProduct, prices, value);
    expect(result.pricierButStrong.score).toBeGreaterThan(result.cheapButWeak.score);
  });
});
