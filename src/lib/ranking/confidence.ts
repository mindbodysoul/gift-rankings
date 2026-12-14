import type { CategoryConfig, ConfidenceResult, DimensionScore, EvidenceObservation, Source } from "../../data/ranking/types";
import { dedupeByGroup } from "./duplication";
import { recencyFactor } from "./weighting";

// Confidence is calculated once, from the category's baseline (default)
// weights — never from a viewer's live preference weights — so it stays
// "standalone... deliberately independent of rank" (methodology.astro's
// existing public promise) rather than becoming another personalised number.
// These composite thresholds (0.25 weighting per factor, 0.7/0.4 level
// cutoffs) are a documented starting point, not empirically derived — revisit
// once a second category's data gives something to calibrate against.
const LEVEL_HIGH = 0.7;
const LEVEL_MODERATE = 0.4;

export function computeConfidence(
  dimensionScores: DimensionScore[],
  observations: EvidenceObservation[],
  sources: Record<string, Source>,
  config: CategoryConfig,
  productId: string,
  now: Date
): ConfidenceResult {
  const weights = config.defaultWeights;
  const weightOf = (dimensionId: string) => weights[dimensionId] ?? 1 / dimensionScores.length;

  const coverage = weightedAverage(dimensionScores.map((d) => [d.coverage, weightOf(d.dimensionId)]));

  const productObservations = observations.filter((o) => o.productId === productId && o.verificationStatus !== "disputed");
  const deduped = dedupeByGroup(productObservations, sources);
  // Distinct independent publishers backing this product at all — not raw
  // observation count, so five articles from one outlet don't read as diverse.
  const publishers = new Set(deduped.map((o) => sources[o.sourceId]?.publisherName).filter((p): p is string => Boolean(p)));
  const sourceDiversity = Math.min(1, publishers.size / 4);

  const agreement = computeAgreement(dimensionScores, config);

  const recency = weightedAverage(
    dimensionScores.map((d) => {
      const dim = config.dimensions.find((x) => x.id === d.dimensionId);
      const obsForDim = deduped.filter((o) => d.observationIds.includes(o.id));
      if (!dim || obsForDim.length === 0) return [0, weightOf(d.dimensionId)] as [number, number];
      const avgRecency = obsForDim.reduce((sum, o) => sum + recencyFactor(o.publishedDate, now, dim.recencyHalfLifeMonths), 0) / obsForDim.length;
      return [avgRecency, weightOf(d.dimensionId)] as [number, number];
    })
  );

  const composite = coverage * 0.25 + sourceDiversity * 0.25 + agreement * 0.25 + recency * 0.25;
  const level: ConfidenceResult["level"] = composite >= LEVEL_HIGH ? "High" : composite >= LEVEL_MODERATE ? "Moderate" : "Limited";

  const explanation = explainLevel(level, { coverage, sourceDiversity, agreement, recency });

  return { level, explanation, factors: { coverage, sourceDiversity, agreement, recency } };
}

function weightedAverage(pairs: Array<[number, number]>): number {
  const weightTotal = pairs.reduce((sum, [, w]) => sum + w, 0);
  if (weightTotal <= 0) return 0;
  return pairs.reduce((sum, [v, w]) => sum + v * w, 0) / weightTotal;
}

// How much independent evidence agrees, per dimension that has enough data
// to judge (2+ distinct observations) — a dimension backed by one source
// can't be scored for "agreement" either way, so it's excluded rather than
// assumed to agree.
function computeAgreement(dimensionScores: DimensionScore[], config: CategoryConfig): number {
  const judgeable = dimensionScores.filter((d) => d.observationIds.length >= 2);
  if (judgeable.length === 0) return 0.5; // not enough data to claim agreement or disagreement
  // A dimension's own coverage already reflects how much weighted evidence
  // converged into its score without conflicting signals cancelling out;
  // used here as the per-dimension agreement proxy until per-observation
  // variance tracking is added (documented simplification).
  const weights = config.defaultWeights;
  return weightedAverage(judgeable.map((d) => [Math.min(1, d.coverage), weights[d.dimensionId] ?? 1 / judgeable.length]));
}

function explainLevel(
  level: ConfidenceResult["level"],
  factors: { coverage: number; sourceDiversity: number; agreement: number; recency: number }
): string {
  if (level === "High") {
    return "Backed by multiple independent, recent, broadly agreeing sources across most scored dimensions.";
  }
  if (level === "Moderate") {
    const gaps: string[] = [];
    if (factors.coverage < 0.6) gaps.push("thinner coverage on some dimensions");
    if (factors.sourceDiversity < 0.6) gaps.push("fewer independent sources");
    if (factors.recency < 0.6) gaps.push("some older evidence");
    return gaps.length ? `Reasonably backed, but with ${gaps.join(" and ")}.` : "Reasonably backed across most dimensions.";
  }
  return "Limited independent evidence so far — treat this as an editorial starting point, not a settled verdict.";
}
