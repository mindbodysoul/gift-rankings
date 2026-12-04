import type { RankingPage } from "../types";
import { coffeeMachines } from "./coffee-machines";
import { airFryers } from "./air-fryers";
import { headphones } from "./headphones";

export { coffeeMachines, airFryers, headphones };

// Single source of truth for "every guide" — the homepage, the sitemap filter,
// and the search index all read from this instead of three separate import lists.
export const allGuides: RankingPage[] = [coffeeMachines, airFryers, headphones];
export const publishedGuides: RankingPage[] = allGuides.filter((g) => g.status === "published");
