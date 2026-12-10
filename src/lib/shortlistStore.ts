// Single source of truth for the shortlist's localStorage schema, shared by
// the vanilla ShortlistDrawer.astro script and the React GuideLeaderboard
// island so both stay in sync on the same data. Dispatches a "shortlist:change"
// window event on every mutation so either side can re-render.

export const SHORTLIST_STORAGE_KEY = "gift-rankings-shortlist-v1";
export const SHORTLIST_CHANGE_EVENT = "shortlist:change";

export interface ShortlistEntry {
  key: string; // `${guideSlug}:${productId}`
  name: string;
  priceRange: string;
  href: string;
  note: string;
  // Optional - added after the first shortlist version shipped, so older
  // saved entries simply have no image rather than a broken one.
  imageUrl?: string;
  guideTitle?: string;
}

export function loadShortlist(): ShortlistEntry[] {
  try {
    const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persist(items: ShortlistEntry[]) {
  try {
    localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // localStorage unavailable (private browsing etc.) - shortlist just won't persist
  }
  window.dispatchEvent(new CustomEvent(SHORTLIST_CHANGE_EVENT));
}

export function isShortlisted(key: string): boolean {
  return loadShortlist().some((i) => i.key === key);
}

export function toggleShortlist(entry: Omit<ShortlistEntry, "note">): boolean {
  const items = loadShortlist();
  const idx = items.findIndex((i) => i.key === entry.key);
  if (idx >= 0) {
    items.splice(idx, 1);
    persist(items);
    return false;
  }
  items.push({ ...entry, note: "" });
  persist(items);
  return true;
}

export function removeFromShortlist(key: string) {
  persist(loadShortlist().filter((i) => i.key !== key));
}

export function updateShortlistNote(key: string, note: string) {
  const items = loadShortlist();
  const item = items.find((i) => i.key === key);
  if (item) {
    item.note = note;
    persist(items);
  }
}

export function parseMinPrice(priceRange: string): number {
  const match = priceRange.match(/\d[\d,]*/);
  return match ? parseInt(match[0].replace(/,/g, ""), 10) : 0;
}
