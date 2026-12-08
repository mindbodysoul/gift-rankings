// Single source of truth for "which host is building this" — imported by both
// astro.config.mjs and BaseLayout.astro so the detection logic never drifts
// between the two. This repo deploys to three places:
//
// - GitHub Pages (production today) — mindbodysoul.github.io/gift-rankings/.
//   Amazon Associates is registered against this exact URL; it keeps working
//   unchanged until a deliberate, separate cutover decision.
// - Netlify — gift-rankings.netlify.app, used only to power the /admin CMS
//   login attempt (currently dead-ended on deprecated Git Gateway, see
//   docs/AUDIT.md). Sets NETLIFY=true, URL=<site url>.
// - Cloudflare Pages — the intended future production host at the custom
//   domain giftrankings.co.uk. Sets CF_PAGES=1, CF_PAGES_BRANCH=<branch>,
//   CF_PAGES_URL=<this specific deployment's own URL>.
//
// Cloudflare Pages builds both the production branch AND every preview
// deployment (PRs, other branches) through the same build command, so
// "is this the real production build" has to be detected per-build, not
// assumed — hence the isCloudflareProduction / isCloudflarePreview split.

export const isNetlify = !!process.env.NETLIFY;
export const isCloudflare = !!process.env.CF_PAGES;

// This repo's production branch is "main" (confirmed via `git branch`).
// Cloudflare Pages defaults the Production environment to the repo's default
// branch, so this assumption holds unless that's changed in the Pages
// dashboard — if it ever is, update this constant to match.
const CLOUDFLARE_PRODUCTION_BRANCH = "main";
export const isCloudflareProduction =
  isCloudflare && process.env.CF_PAGES_BRANCH === CLOUDFLARE_PRODUCTION_BRANCH;
export const isCloudflarePreview = isCloudflare && !isCloudflareProduction;

export const CLOUDFLARE_PRODUCTION_DOMAIN = "https://giftrankings.co.uk";

export function resolveBase(): string {
  if (isNetlify || isCloudflare) return "/";
  return "/gift-rankings/";
}

export function resolveSite(): string {
  if (isNetlify) {
    return process.env.URL || "https://gift-rankings.netlify.app";
  }
  if (isCloudflare) {
    // Preview deployments must NOT claim to be the production domain in their
    // canonical/OG/sitemap URLs — CF_PAGES_URL is Cloudflare's own per-deployment
    // preview URL, exactly for this purpose.
    return isCloudflareProduction
      ? CLOUDFLARE_PRODUCTION_DOMAIN
      : process.env.CF_PAGES_URL || CLOUDFLARE_PRODUCTION_DOMAIN;
  }
  return "https://mindbodysoul.github.io";
}
