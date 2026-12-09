import { resolveGuide } from "./resolveGuide";
import { parseMinPrice, bracketFor, type Bracket } from "./budget";
import { publishedGuides } from "../data/guides";
import type { RankingPage, ResolvedGiftItem } from "../data/types";
import { coffeeMachineProducts } from "../data/products/coffee-machines";
import { airFryerProducts } from "../data/products/air-fryers";
import { headphoneProducts } from "../data/products/headphones";
import { pizzaOvenProducts } from "../data/products/pizza-ovens";
import { automaticWatchProducts } from "../data/products/automatic-watches";
import { cookwareSetProducts } from "../data/products/cookware-sets";
import { hairStylingToolProducts } from "../data/products/hair-styling-tools";
import { laptopProducts } from "../data/products/laptops";
import { homeGymEquipmentProducts } from "../data/products/home-gym-equipment";

// Matches each guide slug to its own product catalog, the same pairing each
// reviews/*.astro page uses individually — gathered here once so any page
// (homepage, guides directory) can compute a real min price/top rating per
// guide without re-deriving this map.
const catalogBySlug: Record<string, Parameters<typeof resolveGuide>[1]> = {
  "best-coffee-machines-uk": coffeeMachineProducts,
  "best-air-fryers-uk": airFryerProducts,
  "best-headphones-uk": headphoneProducts,
  "best-pizza-ovens-uk": pizzaOvenProducts,
  "best-automatic-watches-uk": automaticWatchProducts,
  "best-cookware-sets-uk": cookwareSetProducts,
  "best-hair-styling-tools-uk": hairStylingToolProducts,
  "best-laptops-uk": laptopProducts,
  "best-home-gym-equipment-uk": homeGymEquipmentProducts,
};

export interface GuideStats {
  guide: RankingPage;
  items: ResolvedGiftItem[];
  // The #1 pick's price, not the cheapest item in the guide — every guide
  // spans budget-to-premium options, so bucketing by the literal minimum
  // would put almost every guide in the lowest bracket. The top pick is what
  // actually represents "what this guide is about" price-wise.
  topItemPrice: number;
  bracket: Bracket;
  topItem?: ResolvedGiftItem;
  itemCount: number;
}

export function getGuideStats(): GuideStats[] {
  return publishedGuides.map((guide) => {
    const catalog = catalogBySlug[guide.slug];
    const items = resolveGuide(guide, catalog);
    const topItem = items.find((i) => i.rank === 1) ?? items[0];
    const topItemPrice = topItem ? parseMinPrice(topItem.priceRange) : 0;
    const bracket = bracketFor(topItemPrice);
    return { guide, items, topItemPrice, bracket, topItem, itemCount: items.length };
  });
}
