---
name: write-ranking
description: Research and add a new Top 10 gift-ranking page to this site (e.g. "write a ranking for blenders" or "add a backpacks guide"). Finds real, current products via web search, writes original pros/cons copy, and wires up the data file, Astro page, nav link and homepage card following this project's existing conventions.
---

# Writing a new Top 10 ranking page

This project (`gift-rankings`) is a small Astro site of Top 10 gift guides
with Amazon affiliate links. Three guides already exist —
[`src/data/coffee-machines.ts`](../../../src/data/coffee-machines.ts),
[`air-fryers.ts`](../../../src/data/air-fryers.ts), and
[`headphones.ts`](../../../src/data/headphones.ts) — read one of them first
as the template for tone, length, and structure before writing a new one.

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
   Match the tone of the existing files: plain, specific, slightly
   opinionated, no marketing fluff.

5. **Create the data file** at `src/data/<category>.ts`, typed as
   `RankingPage` from [`src/data/types.ts`](../../../src/data/types.ts).
   Copy the shape of an existing file exactly, including a `badge` (short
   category label like "Best Overall", "Best Value", "Best for Beginners" —
   one per item, not repeated) and a `rating` (0-5 in 0.5 steps). The rating
   is an editorial confidence score, not a measured benchmark — say so (the
   "How we rank" note in `RankingList.astro` already covers this site-wide,
   don't repeat it per item). Leave `corroboration` unset unless the
   youtube-research pipeline below has actually found cross-video agreement
   for that specific item — never write a corroboration claim you haven't
   verified against real stored data.

6. **Look up each product's real ASIN** on amazon.co.uk (search
   `"<product name>" site:amazon.co.uk`, extract the 10-character ASIN
   from the `/dp/<ASIN>` URL) and set it as the item's `asin` field. Never
   guess or invent an ASIN — if you can't confidently match the real
   listing, leave `asin` unset; `affiliateUrl()` in `src/lib/affiliate.ts`
   falls back to an Amazon search link automatically, which is safe, just
   a worse click-through than a direct product link. A wrong ASIN sending
   a reader to the wrong product is worse than no direct link at all. For
   10 products, delegating the ASIN lookups to a research subagent (one
   call covering the whole category) is faster than doing them one by one.

7. **Create the page** at `src/pages/best-<category>-uk.astro` — copy
   `best-headphones-uk.astro` and swap the import/variable for your new
   data file. `RankingList.astro` and `BaseLayout.astro` need no changes —
   the buy link is built automatically from each item via `affiliateUrl()`.

8. **Add it to navigation**: a link in `src/layouts/BaseLayout.astro`'s
   `<nav>`, and an entry in the `guides` array in `src/pages/index.astro`
   so it gets a homepage card.

9. **Verify**: run `npm run build` and fix any errors, then start the dev
   server and visually check the new page (card on the homepage, nav link
   works, each item has a working "Check price on Amazon" link pointing at
   `amazon.co.uk` with the site's affiliate tag).

## Cross-referencing with YouTube (optional, improves confidence over time)

`scripts/youtube_research.py <category> "<search query>"` searches YouTube
via yt-dlp (no API key needed) and accumulates video metadata + transcripts
into `data/youtube-research/<category>.json`, never overwriting past runs.
After reading a video's `transcriptText` and recording what it actually
ranked in its `extractedRanking` field, `scripts/youtube_insights.py
<category>` tallies which products multiple independent videos/channels
agree on. Only promote that into a `corroboration` string on the matching
item in `src/data/<category>.ts` once there's real stored data behind it —
and check the product is actually sold in the UK (a glowing US review
video means nothing if the exact product isn't on amazon.co.uk) before
adding or swapping anything into the list on the strength of it.
