import type { ConfidenceResult, DimensionScore, GuideRankingData } from "../../data/ranking/types";
import { computeDimensionScores, computeValueDimension } from "./dimensionScore";
import { computeConfidence } from "./confidence";
import { parsePriceRange } from "../budget";

export interface ResolvedProductRanking {
  productId: string;
  dimensionScores: DimensionScore[]; // includes the derived "value" dimension
  confidence: ConfidenceResult;
  specs?: Record<string, string | number | boolean>;
}

export interface ResolvableItem {
  id: string;
  priceRange: string;
  specs?: Record<string, string | number | boolean>;
}

// Build-time join between a guide's resolved products and its evidence
// store. Throws on any evidence row referencing an unknown product, source,
// or dimension — mirroring resolveGuide()'s existing fail-fast discipline
// for unknown productIds, extended to the evidence layer.
export function resolveEvidence(items: ResolvableItem[], data: GuideRankingData, now: Date): Record<string, ResolvedProductRanking> {
  const { category, sources, observations } = data;
  const productIds = items.map((i) => i.id);

  for (const obs of observations) {
    if (!productIds.includes(obs.productId)) {
      throw new Error(`Evidence observation "${obs.id}" references unknown productId "${obs.productId}"`);
    }
    if (!sources[obs.sourceId]) {
      throw new Error(`Evidence observation "${obs.id}" references unknown sourceId "${obs.sourceId}"`);
    }
    if (!category.dimensions.some((d) => d.id === obs.dimensionId)) {
      throw new Error(`Evidence observation "${obs.id}" references unknown dimensionId "${obs.dimensionId}" for category "${category.id}"`);
    }
  }

  const nonDerivedDimensions = category.dimensions.filter((d) => !d.isDerived);
  const derivedDimensions = category.dimensions.filter((d) => d.isDerived);

  const scoresByDimension: Record<string, Record<string, DimensionScore>> = {};
  for (const dimension of nonDerivedDimensions) {
    scoresByDimension[dimension.id] = computeDimensionScores(productIds, dimension, observations, sources, category, now);
  }

  const priceByProduct: Record<string, number> = Object.fromEntries(items.map((i) => [i.id, parsePriceRange(i.priceRange).mid]));

  for (const dimension of derivedDimensions) {
    const otherScoresByProduct: Record<string, DimensionScore[]> = Object.fromEntries(
      productIds.map((id) => [id, nonDerivedDimensions.map((d) => scoresByDimension[d.id][id])])
    );
    scoresByDimension[dimension.id] = computeValueDimension(productIds, otherScoresByProduct, priceByProduct, dimension);
  }

  const specsByProduct = Object.fromEntries(items.map((i) => [i.id, i.specs]));

  const result: Record<string, ResolvedProductRanking> = {};
  for (const productId of productIds) {
    const dimensionScores = category.dimensions.map((d) => scoresByDimension[d.id][productId]);
    const confidence = computeConfidence(dimensionScores, observations, sources, category, productId, now);
    result[productId] = { productId, dimensionScores, confidence, specs: specsByProduct[productId] };
  }
  return result;
}
