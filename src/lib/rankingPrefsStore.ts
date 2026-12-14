import type { WeightVector } from "../data/ranking/types";

export interface RankingPrefs {
  presetId: string;
  weights: WeightVector;
  filters: Record<string, string | number | boolean>;
}

const STORAGE_PREFIX = "gift-rankings-ranking-prefs-v1:";

// Deliberately localStorage only, keyed per guide — never synced to the URL
// querystring (unlike the guides-directory category/budget filters), so a
// preference combination never becomes an indexable page.
export function loadRankingPrefs(guideSlug: string): RankingPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + guideSlug);
    return raw ? (JSON.parse(raw) as RankingPrefs) : null;
  } catch {
    return null;
  }
}

export function saveRankingPrefs(guideSlug: string, prefs: RankingPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + guideSlug, JSON.stringify(prefs));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — preferences
    // simply won't persist across visits this time; the page still works.
  }
}
