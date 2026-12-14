import { describe, expect, it } from "vitest";
import { dedupeByGroup } from "./duplication";
import { testSources } from "./__fixtures__/syntheticCategory";
import type { EvidenceObservation } from "../../data/ranking/types";

function obs(partial: Partial<EvidenceObservation> & Pick<EvidenceObservation, "id" | "sourceId">): EvidenceObservation {
  return {
    productId: "prod-a",
    dimensionId: "perf",
    kind: "rating",
    value: 70,
    polarity: "positive",
    publishedDate: "2026-01-01",
    retrievedDate: "2026-01-02",
    verificationStatus: "verified",
    ...partial,
  };
}

describe("dedupeByGroup", () => {
  it("collapses a syndicated group down to one representative", () => {
    const original = obs({ id: "o-original", sourceId: "src-independent-review", duplicationGroupId: "g1", publishedDate: "2026-01-01" });
    const syndicated = obs({ id: "o-syndicated", sourceId: "src-derivative-copy", duplicationGroupId: "g1", publishedDate: "2026-02-01" });
    const result = dedupeByGroup([original, syndicated], testSources);
    expect(result).toHaveLength(1);
  });

  it("prefers the primary-research source over a derivative restatement", () => {
    const original = obs({ id: "o-original", sourceId: "src-independent-review", duplicationGroupId: "g1" });
    const syndicated = obs({ id: "o-syndicated", sourceId: "src-derivative-copy", duplicationGroupId: "g1" });
    const result = dedupeByGroup([syndicated, original], testSources);
    expect(result[0].id).toBe("o-original");
  });

  it("leaves observations without a duplicationGroupId untouched", () => {
    const a = obs({ id: "o-a", sourceId: "src-independent-review" });
    const b = obs({ id: "o-b", sourceId: "src-customer-feedback" });
    const result = dedupeByGroup([a, b], testSources);
    expect(result).toHaveLength(2);
  });
});
