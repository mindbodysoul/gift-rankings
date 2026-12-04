import type { Product, RankingPage, ResolvedGiftItem } from "../data/types";

export function resolveGuide(page: RankingPage, catalog: Record<string, Product>): ResolvedGiftItem[] {
  return page.entries.map((entry) => {
    const product = catalog[entry.productId];
    if (!product) {
      throw new Error(`Unknown productId "${entry.productId}" in guide "${page.slug}"`);
    }
    return { ...product, ...entry };
  });
}
