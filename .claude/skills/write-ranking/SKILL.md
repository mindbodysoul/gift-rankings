---
name: write-ranking
description: Research and add a new Top 10 gift-ranking page to this site (e.g. "write a ranking for blenders" or "add a backpacks guide"). Finds real, current products via web search, writes original pros/cons copy, and wires up the data files, Astro page, nav link and homepage card following this project's existing conventions.
---

# Writing a new Top 10 ranking page

This project (`gift-rankings`) is a small Astro site of Top 10 gift guides
with Amazon affiliate links. Three guides already exist — read
[`src/content/guides/coffee-machines.json`](../../../src/content/guides/coffee-machines.json)
and its matching
[`src/content/products/coffee-machines.json`](../../../src/content/products/coffee-machines.json)
first as the template before writing a new one.

**Data lives in JSON, not TypeScript**, specifically so it's editable both by
hand and via the Decap CMS admin at `/admin` (see `public/admin/config.yml`).
Each category has two files:
- `src/content/products/<category>.json` — `{ "products": [ {id, name, asin?, imageUrl?, priceRange}, ... ] }`,
  the shared catalogue (reusable across guides later).
- `src/content/guides/<category>.json` — the actual page: title/slug/
  description/updated/updatedISO/status, plus `entries` (rank/badge/rating/
  blurb/pros/cons/corroboration, each referencing a product by `productId`).

A thin `.ts` wrapper per file (`src/data/products/<category>.ts`,
`src/data/guides/<category>.ts`) just imports the JSON and types it — these
exist so the rest of the app (`resolveGuide()`, the page files) never has to
deal with raw JSON directly. Keep this pattern for any new category.

## Steps

1. **Pick the slug.** Follow the existing pattern: `best-<category>-uk`
   (e.g. `best-blenders-uk`).

2. **Research real products — don't invent them.** Use web search for 2-3
   queries like `"best <category> UK <current year> review"` to find what's
   actually being recommended right now, across budget/mid/premium tiers.
   Every product on the list must be a real, currently-sold product. Never
   fabricate a product name, model number, or an exact price — if you
   can't verify a detail, use an approximate price **range** (e.g.
   `"£60–£80"`), the way the existing data files do, rather than a precise
   figure you can't back up.

3. **Pick 10 distinct products** spanning the price range, the same way
   the existing guides mix a budget pick, a few mid-range options, a
   premium/splurge pick, and one or two specialist picks (e.g. "best for
   travel", "best for pizza").

4. **Write original copy for each item** — do not copy sentences from
   review sites (copyright). For each product write:
   - a 1–3 sentence blurb in your own words, framed as *why this is a good
     gift* (not just a spec dump)
   - 2–3 pros
   - 2–3 cons
   - a `badge` (short label like "Best Overall", "Best Value")
   - a `rating` (0-5 in 0.5 steps) — an editorial confidence score, not a
     measured benchmark (the "How we rank" note in `RankingList.astro`
     already explains this site-wide; don't repeat it per item)
   Match the tone of the existing files: plain, specific, slightly
   opinionated, no marketing fluff. Leave `corroboration` unset unless the
   youtube-research pipeline below actually found cross-video agreement for
   that specific item — never write a corroboration claim you haven't
   verified against real stored data.

5. **Look up each product's real ASIN** on amazon.co.uk (search
   `"<product name>" site:amazon.co.uk`, extract the 10-character ASIN
   from the `/dp/<ASIN>` URL) and set it as the product's `asin` field in
   the products JSON file. Never guess or invent an ASIN — if you can't
   confidently match the real listing, leave `asin` unset; `affiliateUrl()`
   in `src/lib/affiliate.ts` falls back to an Amazon search link
   automatically, which is safe, just a worse click-through than a direct
   product link. A wrong ASIN sending a reader to the wrong product is worse
   than no direct link at all. For 10 products, delegating the ASIN lookups
   to a research subagent (one call covering the whole category) is faster
   than doing them one by one.

6. **Create the four files**: `src/content/products/<category>.json`,
   `src/content/guides/<category>.json`, and the two thin `.ts` wrappers in
   `src/data/products/` and `src/data/guides/` (copy an existing category's
   wrapper exactly — only the filename/variable name/import path change).
   Add the guide to the `allGuides` array in
   [`src/data/guides/index.ts`](../../../src/data/guides/index.ts).

7. **Create the page** at `src/pages/reviews/best-<category>-uk.astro` —
   copy `best-headphones-uk.astro` and swap the imports for your new data
   files. `RankingList.astro` and `BaseLayout.astro` need no changes — the
   buy link, breadcrumbs, structured data, and comments section are all
   built automatically from `page`/`items`.

8. **Add it to navigation**: an entry in
   [`src/config/navigation.ts`](../../../src/config/navigation.ts)'s
   `primaryNav` array — the homepage card comes for free once the guide is
   in `allGuides` (step 6) with `status: "published"`.

9. **Verify**: run `npm run build` and `npx astro check`, fix any errors,
   then start the dev server and visually check the new page (card on the
   homepage, nav link works, each item has a working "Check price on Amazon"
   link pointing at `amazon.co.uk` with the site's affiliate tag).

## Cross-referencing with YouTube (optional, improves confidence over time)

`scripts/youtube_research.py <category> "<search query>"` searches YouTube
via yt-dlp (no API key needed) and accumulates video metadata + transcripts
into `data/youtube-research/<category>.json`, never overwriting past runs.
**Before relying on or expanding this pipeline, read the rights-verification
flag in `docs/AUDIT.md`** — the commercial-use terms for scraping YouTube's
auto-captions this way haven't been formally checked.

After reading a video's `transcriptText` and recording what it actually
ranked in its `extractedRanking` field, `scripts/youtube_insights.py
<category>` tallies which products multiple independent videos/channels
agree on. Only promote that into a `corroboration` string on the matching
item in the guide's JSON file once there's real stored data behind it — and
check the product is actually sold in the UK (a glowing US review video
means nothing if the exact product isn't on amazon.co.uk) before adding or
swapping anything into the list on the strength of it.

## Editing via the CMS instead of by hand

Once Netlify + Decap CMS are set up (see `docs/AUDIT.md`), any of this —
new entries, price updates, corrections — can also be done through the
form-based admin at `/admin` instead of editing JSON directly. The schema in
`public/admin/config.yml` must stay in sync with `src/data/types.ts` if the
data shape ever changes.
