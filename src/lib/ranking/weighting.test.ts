import { describe, expect, it } from "vitest";
import { weightForObservation } from "./weighting";
import { testCategory, testSources } from "./__fixtures__/syntheticCategory";
import type { EvidenceObservation } from "../../data/ranking/types";

const now = new Date("2026-06-01");
const perf = testCategory.dimensions.find((d) => d.id === "perf")!;

function obs(partial: Partial<EvidenceObservation>): EvidenceObservation {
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
    ...partial,
  };
}

describe("weightForObservation", () => {
  it("weighs a sponsored source lower than an independent one, all else equal", () => {
    const independent = weightForObservation(obs({ sourceId: "src-independent-review" }), testSources["src-independent-review"], perf, testCategory, now);
    const sponsored = weightForObservation(obs({ sourceId: "src-sponsored" }), testSources["src-sponsored"], perf, testCategory, now);
    expect(sponsored).toBeLessThan(independent);
  });

  it("weighs a derivative (non-primary-research) source lower than the original", () => {
    const original = weightForObservation(obs({ sourceId: "src-independent-review" }), testSources["src-independent-review"], perf, testCategory, now);
    const derivative = weightForObservation(obs({ sourceId: "src-derivative-copy" }), testSources["src-derivative-copy"], perf, testCategory, now);
    expect(derivative).toBeLessThan(original);
  });

  it("decays weight for older evidence", () => {
    const fresh = weightForObservation(obs({ publishedDate: "2026-05-01" }), testSources["src-independent-review"], perf, testCategory, now);
    const stale = weightForObservation(obs({ publishedDate: "2020-01-01" }), testSources["src-independent-review"], perf, testCategory, now);
    expect(stale).toBeLessThan(fresh);
  });

  it("returns zero for a source type with no credibility on this dimension", () => {
    const weight = weightForObservation(obs({ sourceId: "src-forum", dimensionId: "perf" }), testSources["src-forum"], perf, testCategory, now);
    expect(weight).toBe(0);
  });

  it("excludes disputed evidence entirely", () => {
    const weight = weightForObservation(obs({ verificationStatus: "disputed" }), testSources["src-independent-review"], perf, testCategory, now);
    expect(weight).toBe(0);
  });

  it("is deterministic for identical inputs", () => {
    const a = weightForObservation(obs({}), testSources["src-independent-review"], perf, testCategory, now);
    const b = weightForObservation(obs({}), testSources["src-independent-review"], perf, testCategory, now);
    expect(a).toBe(b);
  });
});
