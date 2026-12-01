// Your Amazon Associates tracking ID — every link on the site is built from this one constant.
export const AMAZON_TAG = "giftrankingsu-21";

export const AMAZON_DOMAIN = "amazon.co.uk";

// Links directly to the specific product listing when we have a verified ASIN for it.
// Falls back to an Amazon search for the product name when we don't — a search link
// still works, it's just a worse conversion than landing straight on the product.
export function affiliateUrl(item: { name: string; asin?: string }): string {
  if (item.asin) {
    return `https://www.${AMAZON_DOMAIN}/dp/${item.asin}?tag=${AMAZON_TAG}`;
  }
  const query = encodeURIComponent(item.name);
  return `https://www.${AMAZON_DOMAIN}/s?k=${query}&tag=${AMAZON_TAG}`;
}
