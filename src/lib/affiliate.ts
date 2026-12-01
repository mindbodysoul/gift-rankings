// Your Amazon Associates tracking ID. Sign up at https://affiliate-program.amazon.co.uk/
// and replace this placeholder — every link on the site is built from this one constant.
export const AMAZON_TAG = "yourtag-21";

export const AMAZON_DOMAIN = "amazon.co.uk";

// We link to an Amazon search for the product name rather than a hardcoded ASIN/product
// page: ASINs and exact listings change over time, so a search link stays correct instead
// of quietly rotting into a dead or wrong product page.
export function affiliateSearchUrl(productName: string): string {
  const query = encodeURIComponent(productName);
  return `https://www.${AMAZON_DOMAIN}/s?k=${query}&tag=${AMAZON_TAG}`;
}
