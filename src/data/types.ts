export interface GiftItem {
  rank: number;
  name: string;
  priceRange: string;
  blurb: string;
  pros: string[];
  cons: string[];
}

export interface RankingPage {
  title: string;
  slug: string;
  description: string;
  updated: string;
  items: GiftItem[];
}
