import type { RankingPage } from "../types";
import { coffeeMachines } from "./coffee-machines";
import { airFryers } from "./air-fryers";
import { headphones } from "./headphones";
import { pizzaOvens } from "./pizza-ovens";
import { automaticWatches } from "./automatic-watches";
import { cookwareSets } from "./cookware-sets";
import { hairStylingTools } from "./hair-styling-tools";
import { laptops } from "./laptops";
import { homeGymEquipment } from "./home-gym-equipment";

export {
  coffeeMachines,
  airFryers,
  headphones,
  pizzaOvens,
  automaticWatches,
  cookwareSets,
  hairStylingTools,
  laptops,
  homeGymEquipment,
};

// Single source of truth for "every guide" — the homepage, the sitemap filter,
// and the search index all read from this instead of separate import lists.
export const allGuides: RankingPage[] = [
  coffeeMachines,
  airFryers,
  headphones,
  pizzaOvens,
  automaticWatches,
  cookwareSets,
  hairStylingTools,
  laptops,
  homeGymEquipment,
];
export const publishedGuides: RankingPage[] = allGuides.filter((g) => g.status === "published");
