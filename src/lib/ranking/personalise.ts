import type { CategoryConfig, DimensionScore, WeightVector } from "../../data/ranking/types";

export interface CombinedScore {
  score: number;
  coverage: number;
  excludedDimensions: string[];
}

// Weighted combination of a product's dimension scores into one personalised
// score. Evidence weighting (already baked into each DimensionScore) and
// preference weighting (the `weights` argument here) are kept as two
// separate calculations, exactly per the brief — this function only ever
// combines already-scored dimensions, it never re-touches raw evidence.
export function combinePersonalisedScore(dimensionScores: DimensionScore[], weights: WeightVector, config: CategoryConfig): CombinedScore {
  const minRequirements = config.minEvidenceRequirements;
  const eligible = dimensionScores.filter((d) => d.coverage >= (minRequirements[d.dimensionId] ?? 0));
  const excludedDimensions = dimensionScores.filter((d) => !eligible.includes(d)).map((d) => d.dimensionId);

  const rawWeights = eligible.map((d) => Math.max(0, weights[d.dimensionId] ?? 0));
  const weightTotal = rawWeights.reduce((a, b) => a + b, 0);

  if (weightTotal <= 0) {
    // Every dimension the viewer weighted lacks sufficient evidence (or all
    // weights are 0). Neutral midpoint, zero coverage — never a fabricated
    // high or low score standing in for "we don't know."
    return { score: 50, coverage: 0, excludedDimensions };
  }

  const normalisedWeights = rawWeights.map((w) => w / weightTotal);
  const score = eligible.reduce((sum, d, i) => sum + d.score * normalisedWeights[i], 0);
  const coverage = eligible.reduce((sum, d, i) => sum + d.coverage * normalisedWeights[i], 0);

  return { score, coverage, excludedDimensions };
}
