export interface Product {
  id: string; // stable slug, e.g. "delonghi-magnifica-start" — not the ASIN
  name: string;
  // Amazon ASIN for the specific product listing, when a verified one is known.
  // Falls back to an Amazon search link when omitted — see affiliateUrl() in lib/affiliate.ts.
  asin?: string;
  // Real product photo URL, sourced legitimately (Amazon Associates SiteStripe
  // or the Product Advertising API once eligible). Never scraped from elsewhere.
  // Omit rather than fake a placeholder.
  imageUrl?: string;
  // Additional verified photos, e.g. from an image API (Awin/Impact creative
  // feeds). Rendering prefers this over imageUrl when present; omit entirely
  // until a real feed actually supplies these — never backfill with guesses.
  imageUrls?: string[];
  // Manufacturer part/model number (e.g. "ECAM220.60.B"), distinct from the
  // consumer-facing `name`. Sourced from the brand's own site or a UK
  // retailer's spec table and cross-checked against `asin` — never guessed
  // from a substring of the name. Used to look up real product images via
  // catalogues that key on Brand+MPN (e.g. Icecat) rather than scraping.
  // Omitted rather than included at low confidence — see scripts/icecat_match.mjs.
  mpn?: string;
  priceRange: string;
  // Per-retailer prices for products Awin/Impact track, in addition to the
  // Amazon listing. Populate only once a real feed confirms both the price
  // and the link — this stays empty/omitted until that integration is live.
  offers?: Array<{ retailer: string; price: string; url: string }>;
  // Category-specific factual specs (e.g. drawer count, capacity in litres),
  // sourced from manufacturer documentation with the same "omit rather than
  // guess" discipline as asin/mpn above. Read by ranking engine hard filters
  // (src/data/ranking/) — a missing key must always fail a filter that reads
  // it, never silently pass. Not every category populates this.
  specs?: Record<string, string | number | boolean>;
}

export interface GuideEntry {
  productId: string; // references a Product in the matching src/data/products/*.ts catalog
  rank: number;
  // Short category label, e.g. "Best Overall", "Best Value", "Design Pick".
  badge?: string;
  // Editorial confidence rating, 0-5 in 0.5 steps. Stays per-guide, not on the
  // shared Product, since the same product can be framed/rated differently
  // across articles. NOT a lab-measured benchmark or customer rating — see the
  // "How we rank" note rendered on every page, which explains rank order and
  // star rating can diverge on purpose (rank weighs overall fit for most
  // buyers; the star is a standalone quality score for the product on its own
  // terms) rather than treating that as an inconsistency.
  rating: number;
  blurb: string;
  pros: string[];
  cons: string[];
  // Set ONLY when genuinely backed by data/youtube-research/ cross-referencing —
  // e.g. "Confirmed across 2 independent 2026 reviews". Never invent this.
  corroboration?: string;
}

// A GuideEntry merged with its resolved Product — what the page actually renders.
export type ResolvedGiftItem = Product & GuideEntry;

export interface RankingPage {
  title: string;
  slug: string;
  // Broad grouping for the guides directory's category filter, e.g.
  // "Kitchen & Coffee", "Audio & Tech". Not a taxonomy a product belongs to -
  // a property of the guide itself, same as title/description.
  category: string;
  description: string;
  updated: string; // human-readable, e.g. "December 2026" — display only
  updatedISO: string; // e.g. "2026-12-04" — the date this guide's data was actually last checked
  status: "draft" | "published";
  entries: GuideEntry[];
}
