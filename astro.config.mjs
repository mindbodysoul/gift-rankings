// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { allGuides } from './src/data/guides/index';
import { isNetlify, isCloudflare, resolveBase, resolveSite } from './src/lib/deployEnv';

import react from '@astrojs/react';

const draftPaths = allGuides
  .filter((g) => g.status !== 'published')
  .map((g) => `/reviews/${g.slug}/`);

const base = resolveBase();
const site = resolveSite();

// GitHub Pages has no real HTTP-redirect mechanism, so Astro's own `redirects`
// config (which compiles to a meta-refresh HTML page, not a true 301 — see
// docs/AUDIT.md) is the only option there, and stays as-is for that host.
// Netlify and Cloudflare both get a real `public/_redirects` file instead
// (Cloudflare Pages reads it natively; harmless on Netlify), so Astro's
// redirects config is skipped for those builds to avoid generating dead,
// unused stub pages alongside the real ones.
/** @type {Record<string, string>} */
const redirects =
  !isNetlify && !isCloudflare
    ? {
        '/best-coffee-machines-uk': '/gift-rankings/reviews/best-coffee-machines-uk',
        '/best-air-fryers-uk': '/gift-rankings/reviews/best-air-fryers-uk',
        '/best-headphones-uk': '/gift-rankings/reviews/best-headphones-uk',
      }
    : {};

// https://astro.build/config
export default defineConfig({
  site,
  base,
  integrations: [sitemap({
    filter: (page) => !draftPaths.some((p) => page.endsWith(p)),
  }), react()],
  redirects,
});