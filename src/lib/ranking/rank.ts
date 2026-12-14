export interface RankableItem {
  productId: string;
  originalRank: number;
}

export interface RankedItem extends RankableItem {
  score: number;
  coverage: number;
  personalisedRank: number;
}

// Stable, fully deterministic sort: score desc, then the original editorial
// rank as the first tie-break, then productId as a final deterministic
// tie-break so two runs over identical inputs always produce the identical
// order (brief §11's core determinism requirement).
export function rankProducts(items: RankableItem[], scores: Record<string, { score: number; coverage: number }>): RankedItem[] {
  const withScores = items.map((item) => ({
    productId: item.productId,
    originalRank: item.originalRank,
    score: scores[item.productId]?.score ?? 50,
    coverage: scores[item.productId]?.coverage ?? 0,
  }));

  const sorted = [...withScores].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.originalRank !== b.originalRank) return a.originalRank - b.originalRank;
    return a.productId.localeCompare(b.productId);
  });

  return sorted.map((item, i) => ({ ...item, personalisedRank: i + 1 }));
}
