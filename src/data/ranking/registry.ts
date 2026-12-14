import type { GuideRankingData } from "./types";
import { airFryersCategory } from "./categories/air-fryers";
import { airFryerSources, airFryerObservations } from "../evidence/air-fryers";

// The ranking engine's per-guide feature flag: RankingList.astro looks this
// up by page.slug. A guide with no entry here gets zero new code paths —
// it renders exactly as it did before this feature existed.
export const RANKING_REGISTRY: Record<string, GuideRankingData> = {
  "best-air-fryers-uk": {
    category: airFryersCategory,
    sources: airFryerSources,
    observations: airFryerObservations,
  },
};
