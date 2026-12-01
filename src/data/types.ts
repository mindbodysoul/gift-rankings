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
}

export interface RankingPage {
  title: string;
  slug: string;
  description: string;
  updated: string;
  items: GiftItem[];
}
