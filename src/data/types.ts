export interface GiftItem {
  rank: number;
  name: string;
  priceRange: string;
  blurb: string;
  pros: string[];
  cons: string[];
  // Amazon ASIN for the specific product listing, when a verified one is known.
  // Falls back to an Amazon search link when omitted — see affiliateUrl() in lib/affiliate.ts.
  asin?: string;
  // Short category label, e.g. "Best Overall", "Best Value", "Design Pick".
  badge?: string;
  // Editorial confidence rating, 0-5 in 0.5 steps. Not a measured benchmark —
  // see the "How we rank" note rendered on every page for what this does and doesn't mean.
  rating: number;
  // Set ONLY when genuinely backed by data/youtube-research/ cross-referencing —
  // e.g. "Confirmed across 2 independent 2026 reviews". Never invent this.
  corroboration?: string;
  // Real product photo URL, sourced legitimately (Amazon Associates SiteStripe
  // or the Product Advertising API once eligible — see STYLE_GUIDE.md). Never
  // scraped from elsewhere. Omit rather than fake a placeholder.
  imageUrl?: string;
}

export interface RankingPage {
  title: string;
  slug: string;
  description: string;
  updated: string;
  items: GiftItem[];
}
