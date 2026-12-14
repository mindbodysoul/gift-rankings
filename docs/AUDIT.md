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

3 live guides. Source of truth is JSON under `src/content/` — `products/
<category>.json` (shared catalogue: id/name/asin/imageUrl/priceRange) and
`guides/<category>.json` (the page: title/slug/description/dates/status plus
ranked `entries` referencing products by id). A thin typed `.ts` wrapper per
file under `src/data/products/` and `src/data/guides/` is what the rest of
the app actually imports. JSON was chosen specifically so the data is
editable both by hand and via the Decap CMS admin at `/admin` (see below) —
Decap can't sensibly edit arbitrary TypeScript.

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

**Resolved 2026-12-14**: the site owner reviewed YouTube's Terms of Service and
the caption-access terms and determined this use (yt-dlp pulling auto-generated
captions for private research, never republishing the transcripts themselves,
only a derived summary fact) is acceptable. This is a business decision by the
site owner, not a legal opinion — recorded here so the reasoning and date are
traceable. The pipeline may now be scaled to additional categories, including
feeding `youtube_review`-typed observations into the ranking engine
(`src/data/ranking/`, see `RANKING_ENGINE.md`), which previously excluded this
source type pending this decision.

## What Phase A changes vs. what it preserves

**Correction, post-dated**: after this doc was first drafted, the user
clarified that the second master brief is an *incremental* roadmap, not a
reset — where it conflicts with a decision already explicitly agreed, the
earlier agreed decision stands. Two items below were briefly reversed and then
restored accordingly: the URL restructure to `/reviews/` stayed (not
"preserve the flat URLs" as brief 2 initially suggested), and the 0–5 star
rating stayed (improved — see the "How we rank" methodology copy explaining
why rank order and star rating can diverge on purpose — rather than removed).
Standard git workflow (commit/push directly to `main`) also continues, rather
than the branch-and-approval-gate process brief 2 asked for.

**Preserved**: all 30 verified ASINs/affiliate links, the overall "Top 10"
card format and star ratings, direct-to-`main` git workflow.

**Changed**: URLs moved to `/reviews/<slug>` with redirects from the old flat
paths (real 301-equivalent server redirects aren't possible on GitHub Pages —
Astro's static `redirects` compile to a meta-refresh page instead; documented
as a known limitation, not an oversight); two-tier header (white logo/search
strip + blue nav strip) with a lightweight build-time search index; the
Product/GuideEntry data split (`src/data/products/` + `src/data/guides/`);
rank-#1 featured card styling; a genuine last-reviewed date; a more prominent
affiliate disclosure above the methodology box; the logo's ribbon colour
(white → yellow, per the newer brief's explicit spec — see STYLE_GUIDE.md for
why this is a narrow, documented exception to "yellow is for CTAs only");
simple client-side sort presets (Best Overall/Value/Highest Rated) and a basic
2–3 item compare table; baseline technical SEO (sitemap/robots/canonical/OG/
Article+BreadcrumbList+ItemList structured data — deliberately no
Product/Review/AggregateRating anywhere); `/about` + `/methodology` pages.

## Content-editing CMS, comments, video (added 2026-12-08)

The data layer moved from `.ts` object literals to JSON (see "Content" above)
specifically to support this.

**Decap CMS** (`public/admin/`): a git-backed admin UI so content can be
edited by anyone with access, not just by editing code. Backend is
`git-gateway`, which needs **Netlify Identity + Git Gateway** — GitHub Pages
has no equivalent, so this repo now also deploys to **Netlify**
(`netlify.toml`), used *only* to power `/admin` login. The real production
site stays on GitHub Pages at the same URL as always — `astro.config.mjs`
detects which host is building (`process.env.NETLIFY`) and switches `base`/
`site`/`redirects` accordingly, so the two deployments don't collide.

**Status: paused, 2026-12-08.** The Netlify site (`gift-rankings.netlify.app`)
was created and deployed successfully (confirmed healthy, public access).
But **Git Gateway — the specific piece that lets an Identity-logged-in user
save back to GitHub — is deprecated** (confirmed via web search: Netlify
reversed Identity's own deprecation in Feb 2026, but Git Gateway specifically
remains deprecated and is being hidden/discouraged for new sites in the
dashboard, which is why it was hard to find). Building new infrastructure on
a deprecated component isn't a good foundation, so this path is on hold.

**Current interim approach**: edit `src/content/**/*.json` directly via
GitHub's own web file editor (click the pencil icon on any file at
github.com) — zero setup, works today, not a polished form but no further
account/infrastructure work needed.

**If a real CMS is revisited later**: Decap's own current guidance (per
`decaporg/decap-cms` discussion #7419) is to move off Git Gateway toward a
Git-host OAuth backend directly, or consider **Sveltia CMS** — an actively-
maintained, Decap-config-compatible replacement that doesn't depend on Git
Gateway. Either still needs a GitHub OAuth App + a small token-exchange proxy
(a Netlify Function or Cloudflare Worker), which is genuinely more setup, not
less — just on a maintained foundation instead of a deprecated one. The
`public/admin/` scaffold and Netlify deployment are left in place (harmless,
free) in case this is picked back up.

**Giscus comments** (`src/components/Comments.astro`, used in
`RankingList.astro`): free, backed by GitHub Discussions on this repo, no
ads, no tracking. Currently **inert** (`GISCUS_REPO_ID`/`GISCUS_CATEGORY_ID`
are placeholders) until:
1. Enable Discussions: repo Settings → General → Features → Discussions.
2. Install the Giscus app: github.com/apps/giscus → configure → select this
   repo.
3. Visit giscus.app, pick this repo, pick a Discussion category (e.g.
   "Comments"), copy the generated `data-repo-id`/`data-category-id` values
   and give them to Claude to drop into `Comments.astro`.

**YouTube embeds** (`src/components/YouTubeEmbed.astro`): ready to use in any
guide — `<YouTubeEmbed videoId="..." title="..." />` — via
`youtube-nocookie.com` (no tracking cookies until the viewer presses play).
No setup needed, works today.

**Ads / "AI search" optimisation**: not started. Ad networks beyond Google
AdSense (Mediavine, Ezoic, etc.) require meaningful existing traffic
(typically 10k+ monthly sessions) before they'll even accept an application —
this isn't a tooling gap, it's a real eligibility threshold. AdSense has a
lower bar and can be applied for whenever the user wants (their own Google
account). "AI search"/generative-engine-optimisation work (FAQ schema, more
citation-friendly content structure) is a content task, not yet scoped.

## Content expansion: 6 new categories (2026-12-08)

Chosen by the user based on real Amazon UK commission-rate economics
(watches 6%, kitchen/home categories 5%, vs. electronics' much lower rate) —
higher-ticket categories in better-commission verticals. Site grew from 3
guides (30 products) to **9 guides (90 products)**: pizza ovens, automatic
watches, cookware sets, hair styling tools, laptops, home gym equipment,
alongside the original coffee machines/air fryers/headphones.

Each category was researched by a dedicated agent following the same rigor
as the original 3: real currently-sold products only, ASINs verified against
actual amazon.co.uk listings (not guessed), original non-copied blurb/pros/
cons, approximate price **ranges** not false-precision figures. One real
gap surfaced and handled correctly: the laptops research flagged the Apple
MacBook Pro 14" M4 (16GB/512GB) as **ASIN not confidently found** (search
only turned up Renewed listings or a different RAM variant) — left unset
rather than guessed, so `affiliateUrl()` falls back to a search link for
that one item only. The Dell 14 Plus's price range (£900–£1,300) is
deliberately wide because the agent found genuinely conflicting live prices
rather than picking one and presenting false confidence.

Navigation (`src/config/navigation.ts`) now lists all 9 — wraps cleanly onto
2 lines on desktop via existing flex-wrap CSS, no layout changes needed.
