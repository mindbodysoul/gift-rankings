import type { APIRoute } from "astro";
import { isCloudflarePreview, resolveBase, resolveSite } from "../lib/deployEnv";

// A plain static public/robots.txt can't know which host built it, so it
// previously had the GitHub Pages sitemap URL hardcoded — wrong as soon as
// this builds for Cloudflare or Netlify. Generating it at build time from
// the same resolveSite()/resolveBase() astro.config.mjs uses keeps it
// correct for every host automatically.
export const GET: APIRoute = () => {
  const sitemapUrl = `${resolveSite()}${resolveBase()}sitemap-index.xml`;

  const body = isCloudflarePreview
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
