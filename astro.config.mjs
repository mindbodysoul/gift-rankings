// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { allGuides } from './src/data/guides/index';

const draftPaths = allGuides
  .filter((g) => g.status !== 'published')
  .map((g) => `/reviews/${g.slug}/`);

// This repo deploys two ways:
// - GitHub Pages (production, the real public site — Amazon Associates is
//   registered against this exact URL, so it must never change).
// - Netlify (used ONLY to power the /admin Decap CMS editing screen, via
//   Netlify Identity + Git Gateway — GitHub Pages has no equivalent).
// Netlify sets NETLIFY=true and URL=<site url> during its own builds.
const isNetlify = !!process.env.NETLIFY;
const base = isNetlify ? '/' : '/gift-rankings/';
const site = isNetlify
  ? process.env.URL || 'https://gift-rankings.netlify.app'
  : 'https://mindbodysoul.github.io';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  integrations: [
    sitemap({
      filter: (page) => !draftPaths.some((p) => page.endsWith(p)),
    }),
  ],
  redirects: isNetlify
    ? {}
    : {
        '/best-coffee-machines-uk': '/gift-rankings/reviews/best-coffee-machines-uk',
        '/best-air-fryers-uk': '/gift-rankings/reviews/best-air-fryers-uk',
        '/best-headphones-uk': '/gift-rankings/reviews/best-headphones-uk',
      },
});
