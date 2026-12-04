# Audit — Phase A baseline (2026-12-04)

## Stack

- **Framework**: Astro 7.4.13, static output (`output: 'static'`, no adapter).
- **Hosting**: GitHub Pages, deployed by `.github/workflows/deploy.yml`
  (`withastro/action@v3` with `node-version: 22`, then
  `actions/deploy-pages@v4`) on every push to `main`.
- **Base path**: `base: '/gift-rankings/'` in `astro.config.mjs`. Every internal
  link must be built via `import.meta.env.BASE_URL`, not a hardcoded `/`.
- **Live URL**: https://mindbodysoul.github.io/gift-rankings/
- **Repo**: github.com/mindbodysoul/gift-rankings, `main` branch.

## Content

3 live guides, each a hand-written `.ts` data file under `src/data/`:
`coffee-machines.ts` (10 items), `air-fryers.ts` (10 items), `headphones.ts`
(10 items). Each item is currently a single inline object (no shared product
catalog — see Phase A item 5 for the planned split).

## Affiliate links

`src/lib/affiliate.ts` builds `https://www.amazon.co.uk/dp/{asin}?tag={AMAZON_TAG}`
per item. Every one of the 30 items currently has a **manually verified real
ASIN** (looked up via web search against amazon.co.uk listings, cross-checked
for UK availability — one item, "Dualit NewGen," was caught as not existing as a
real product and swapped out before publication; one US-only Ninja model was
considered and rejected for the same reason). `AMAZON_TAG` is the user's live
Associates tracking ID (`giftrankingsu-21`), already approved and in use.

## Existing YouTube research pipeline — what it actually does

`scripts/youtube_research.py` (Python, uses `yt-dlp`, no API key) searches
YouTube, pulls video metadata, and downloads **auto-generated captions** for
matching videos, storing cleaned transcript text in
`data/youtube-research/<category>.json`. `scripts/youtube_insights.py` tallies
cross-video product consensus from manually-annotated `extractedRanking` fields.

**This is not an approved/licensed API integration** — it's `yt-dlp` scraping
YouTube's own auto-caption delivery, the same way a huge number of hobbyist and
research tools do, but with no formal commercial-use license check. The raw
transcripts are stored locally for research only and have **never been
published** on the site — only a derived summary fact (e.g. "confirmed across 2
independent 2026 reviews") made it onto a product's `corroboration` field, which
is categorically different from republishing the captions themselves, but the
underlying rights question for even using YouTube's caption delivery this way is
real and **not resolved**. Per the master brief's own compliance gate (§9):
"verify YouTube caption access and commercial-use permissions... do not treat
publicly accessible captions as a commercial licence."

**Recommendation, not yet actioned**: before scaling this pipeline further (more
categories, more videos), review YouTube's Terms of Service and the relevant
caption-access terms properly, or use an approach with clearer rights (e.g.
reading publicly published written reviews via normal web browsing, which is
what most of this project's product research is already based on). The 3
existing corroboration notes on the live coffee-machines guide are a small,
non-republished editorial summary of findings — low exposure, but not a reason
to expand the approach without checking the rights question first.

## What Phase A changes vs. what it preserves

**Preserved**: all 3 live guide URLs, the GitHub Pages deployment, all 30
verified ASINs/affiliate links, the overall "Top 10" card format.

**Changed**: two-tier header (white logo/search strip + blue nav strip), a
lightweight build-time search index, the Product/GuideEntry data split, removal
of the 0–5 star rating display (replaced with a plain evidence-status line),
rank-#1 featured card styling, a genuine last-reviewed date, a more prominent
affiliate disclosure, the logo's ribbon colour (white → yellow, per the newer
brief's explicit spec), baseline technical SEO (sitemap/robots/canonical/OG/
structured data), and `/about` + `/methodology` pages.

All of this work happens on the `phase-a-foundation` branch and will not be
merged to `main` or deployed without the user's explicit review and go-ahead.
