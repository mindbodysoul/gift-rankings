// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { allGuides } from './src/data/guides/index';

const draftPaths = allGuides
  .filter((g) => g.status !== 'published')
  .map((g) => `/reviews/${g.slug}/`);

// https://astro.build/config
export default defineConfig({
  site: 'https://mindbodysoul.github.io',
  base: '/gift-rankings/',
  integrations: [
    sitemap({
      filter: (page) => !draftPaths.some((p) => page.endsWith(p)),
    }),
  ],
  redirects: {
    '/best-coffee-machines-uk': '/gift-rankings/reviews/best-coffee-machines-uk',
    '/best-air-fryers-uk': '/gift-rankings/reviews/best-air-fryers-uk',
    '/best-headphones-uk': '/gift-rankings/reviews/best-headphones-uk',
  },
});
