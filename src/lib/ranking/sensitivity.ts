import type { CategoryConfig, DimensionScore, WeightVector } from "../../data/ranking/types";
import { combinePersonalisedScore } from "./personalise";
import { rankProducts, type RankableItem } from "./rank";

// Perturbs each dimension's weight slightly and checks whether any product's
// personalised rank swaps as a result — flags ranks whose order is this
// sensitive to small, honest weighting changes, per the brief's sensitivity
// analysis requirement.
export function checkRankStability(
  items: RankableItem[],
  dimensionScoresByProduct: Record<string, DimensionScore[]>,
  weights: WeightVector,
  config: CategoryConfig,
  epsilon = 0.05
): { unstableProductIds: string[] } {
  const baseline = rankWithWeights(items, dimensionScoresByProduct, weights, config);
  const unstable = new Set<string>();

  for (const dimensionId of Object.keys(weights)) {
    const perturbedWeights = { ...weights, [dimensionId]: (weights[dimensionId] ?? 0) + epsilon };
    const perturbed = rankWithWeights(items, dimensionScoresByProduct, perturbedWeights, config);
    for (const baselineItem of baseline) {
      const perturbedRank = perturbed.find((p) => p.productId === baselineItem.productId)?.personalisedRank;
      if (perturbedRank !== undefined && perturbedRank !== baselineItem.personalisedRank) {
        unstable.add(baselineItem.productId);
      }
    }
  }

  return { unstableProductIds: [...unstable] };
}

function rankWithWeights(items: RankableItem[], dimensionScoresByProduct: Record<string, DimensionScore[]>, weights: WeightVector, config: CategoryConfig) {
  const scores: Record<string, { score: number; coverage: number }> = {};
  for (const item of items) {
    scores[item.productId] = combinePersonalisedScore(dimensionScoresByProduct[item.productId] ?? [], weights, config);
  }
  return rankProducts(items, scores);
}
