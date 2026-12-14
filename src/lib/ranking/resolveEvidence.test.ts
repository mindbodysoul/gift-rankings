import { describe, expect, it } from "vitest";
import { resolveEvidence } from "./resolveEvidence";
import { testCategory, testSources } from "./__fixtures__/syntheticCategory";
import type { EvidenceObservation } from "../../data/ranking/types";

const now = new Date("2026-06-01");
const items = [
  { id: "prod-a", priceRange: "£100–£120" },
  { id: "prod-b", priceRange: "£150–£170" },
];

function baseObs(overrides: Partial<EvidenceObservation>): EvidenceObservation {
  return {
    id: "o1",
    productId: "prod-a",
    sourceId: "src-independent-review",
    dimensionId: "perf",
    kind: "rating",
    value: 70,
    polarity: "positive",
    publishedDate: "2026-05-01",
    retrievedDate: "2026-05-02",
    verificationStatus: "verified",
    ...overrides,
  };
}

describe("resolveEvidence", () => {
  it("throws on an observation referencing an unknown productId", () => {
    const observations = [baseObs({ productId: "does-not-exist" })];
    expect(() => resolveEvidence(items, { category: testCategory, sources: testSources, observations }, now)).toThrow(/unknown productId/);
  });

  it("throws on an observation referencing an unknown sourceId", () => {
    const observations = [baseObs({ sourceId: "does-not-exist" })];
    expect(() => resolveEvidence(items, { category: testCategory, sources: testSources, observations }, now)).toThrow(/unknown sourceId/);
  });

  it("throws on an observation referencing an unknown dimensionId", () => {
    const observations = [baseObs({ dimensionId: "does-not-exist" })];
    expect(() => resolveEvidence(items, { category: testCategory, sources: testSources, observations }, now)).toThrow(/unknown dimensionId/);
  });

  it("resolves a per-product ranking (dimension scores + confidence) for valid evidence", () => {
    const observations = [baseObs({})];
    const result = resolveEvidence(items, { category: testCategory, sources: testSources, observations }, now);
    expect(Object.keys(result).sort()).toEqual(["prod-a", "prod-b"]);
    expect(result["prod-a"].dimensionScores.map((d) => d.dimensionId).sort()).toEqual(["perf", "reliability", "value"]);
    expect(result["prod-a"].confidence.level).toBeDefined();
  });

  it("carries each item's specs through, so a hard filter reading them doesn't fail closed by accident", () => {
    const itemsWithSpecs = [
      { id: "prod-a", priceRange: "£100–£120", specs: { drawerCount: 2 } },
      { id: "prod-b", priceRange: "£150–£170" },
    ];
    const result = resolveEvidence(itemsWithSpecs, { category: testCategory, sources: testSources, observations: [] }, now);
    expect(result["prod-a"].specs).toEqual({ drawerCount: 2 });
    expect(result["prod-b"].specs).toBeUndefined();
  });
});
