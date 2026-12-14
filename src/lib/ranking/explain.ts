import type { ConfidenceResult, DimensionScore, RankExplanation, RankExplanationFactor, WeightVector } from "../../data/ranking/types";

// Explains a rank move using real per-dimension contribution deltas against
// the category's baseline (Overall) weights — never generic copy. Every
// evidence id cited here traces back to a real stored observation.
export function explainRanking(
  productId: string,
  originalRank: number,
  personalisedRank: number,
  dimensionScores: DimensionScore[],
  weights: WeightVector,
  baselineWeights: WeightVector,
  confidence: ConfidenceResult,
  lastResearchDate: string
): RankExplanation {
  const topFactors = Object.keys(weights)
    .map((dimensionId): RankExplanationFactor | null => {
      const dimScore = dimensionScores.find((d) => d.dimensionId === dimensionId);
      if (!dimScore) return null;
      const contributionDelta = dimScore.score * ((weights[dimensionId] ?? 0) - (baselineWeights[dimensionId] ?? 0));
      return { dimensionId, contributionDelta };
    })
    .filter((f): f is RankExplanationFactor => f !== null)
    .sort((a, b) => Math.abs(b.contributionDelta) - Math.abs(a.contributionDelta))
    .slice(0, 3);

  const tradeoffs = dimensionScores
    .filter((d) => (weights[d.dimensionId] ?? 0) > 0 && d.score < 40)
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((d) => `Scores lower on ${d.dimensionId.replace(/-/g, " ")}`);

  return {
    productId,
    originalRank,
    personalisedRank,
    rankMovement: originalRank - personalisedRank,
    topFactors,
    tradeoffs,
    confidence,
    supportingEvidenceIds: dimensionScores.flatMap((d) => d.observationIds),
    lastResearchDate,
  };
}
