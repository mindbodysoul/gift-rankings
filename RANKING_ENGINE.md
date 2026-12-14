# Ranking Engine — Evidence & Personalisation

Status: **pilot, air fryers only** (`best-air-fryers-uk`). Every other guide
is untouched and behaves exactly as it did before this existed.

## Why this exists

The rest of the site ranks products from one manually-authored `rating`
(0–5 editorial confidence) plus free-text `blurb`/`pros`/`cons`. This engine
replaces that, for one category so far, with structured evidence observations
→ dimension-level scores → a confidence calculation kept separate from
quality → a personalisation layer (presets, hard filters, advanced weighting)
that re-ranks deterministically. It does not change the approved visual
design, the other 8 guides, the Cloudflare deploy, or affiliate/SEO
infrastructure.

This stays consistent with — doesn't replace — the public promises in
`src/pages/methodology.astro`: rank reflects "gift fit," the confidence score
is "standalone... deliberately independent of rank," and the method is "desk
research, not a lab."

## Concepts, kept separate (never collapsed into one field)

| Concept | Where it lives |
|---|---|
| Product identity & specs | `Product` in `src/data/types.ts` (+ additive `specs?`) |
| Research sources | `Source` — `src/data/ranking/types.ts` |
| Evidence observations | `EvidenceObservation` — one per finding |
| Dimension-level scores | `DimensionScore` — computed, not authored |
| Evidence confidence | `ConfidenceResult` — computed separately from score |
| Default ranking weights | `CategoryConfig.defaultWeights` |
| User-defined preferences | `WeightVector` chosen via a preset or the advanced panel, stored client-side only |
| Hard product constraints | `HardFilterDefinition`, applied before ranking |
| Final personalised ranking | `PersonalisedRanking` / `RankExplanation` |

## Data flow

```
src/content/evidence/air-fryers/{sources,observations}.json   (real, authored)
  -> src/data/evidence/air-fryers.ts                           (thin typed wrapper)
  -> src/data/ranking/registry.ts["best-air-fryers-uk"]        (per-guide feature flag)
  -> src/lib/ranking/resolveEvidence.ts                        (build-time join + referential-integrity check)
  -> RankingList.astro                                         (passes a small `ranking` prop)
  -> RankingBoard.tsx                                          (client-side personalisation + rendering)
```

A guide with no `registry.ts` entry never touches any of this — `ranking` is
simply `undefined` and `RankingBoard.tsx` renders exactly as it always has.

## Build-time vs. client-side

**Build time** (`RankingList.astro`'s frontmatter, Node/SSG context):
`resolveEvidence()` computes, per product, the dimension scores + coverage +
confidence. This is a small vector baked into the page props — not the full
observation/source dump.

**Client-side** (`RankingBoard.tsx`, on every preset/filter/weight change):
`applyHardFilters → combinePersonalisedScore → rankProducts → explainRanking`
— pure, synchronous math over the already-shipped small vector. No network
call, no LLM call, no re-fetch. The server-rendered default HTML (what a
crawler or no-JS visitor sees) is always the Overall-preset order, since
client preferences only apply after hydration. Preferences persist to
`localStorage` only (`src/lib/rankingPrefsStore.ts`) — never to the URL
querystring — so no preference combination becomes an indexable page.

## Scoring math (`src/lib/ranking/`)

1. **`duplication.ts`** — observations sharing a `duplicationGroupId`
   (syndicated articles, a manufacturer claim repeated by several retailers)
   collapse to one representative before anything is weighted, so re-reporting
   the same fact can't inflate a score or confidence.
2. **`weighting.ts`** — per-observation weight = dimension-specific source
   credibility (`CategoryConfig.sourceCredibility[type][dimensionId]`) ×
   sponsorship discount × primary-vs-derivative discount × recency decay
   (`dimension.recencyHalfLifeMonths`) × sample-size shrinkage (empirical-Bayes
   style, K=20) × exact-model-match discount. Disputed evidence is excluded
   entirely (weight 0).
3. **`dimensionScore.ts`** — two stages: aggregate each product's eligible
   evidence into a raw weighted value (native units/scale), then normalise
   across every product in the guide (min-max, or z-score-clamped) into a
   comparable 0–100 `DimensionScore`. A product with **zero** eligible
   evidence gets the **neutral midpoint (50)**, never 0 — missing information
   is never penalised, only reflected honestly as `coverage: 0`. For
   `kind: "measurement"` observations (a raw physical reading, not an
   editorial judgement), sign comes from `dimension.measurementDirection`
   ("lower-is-better" for energy-efficiency — raw watts/kWh/pence-per-hour
   are all consumption measures, so a smaller number is definitionally more
   efficient), not the observation's own `polarity` — `polarity` continues to
   decide sign for `"rating"`/`"qualitative"` observations exactly as before.
   This split was added once real wattage evidence landed and made the
   original polarity-only approach's bug visible (it was scoring higher
   wattage as "more efficient").
4. **`computeValueDimension()`** (same file) — "value" is never scored from
   its own evidence pool. It's derived from the product's other (non-derived)
   dimension scores, equally averaged (not the viewer's live weights — so
   selecting "Best value" can't create a circular dependency on itself),
   divided by a verified representative price (`parsePriceRange().mid` —
   `src/lib/budget.ts`), then normalised across products the same way.
5. **`confidence.ts`** — calculated from the category's **baseline** weights
   only (never the viewer's live weights, so it stays "independent of rank"
   exactly as the methodology page promises): weighted coverage, distinct
   independent publisher count, per-dimension agreement (using coverage as a
   proxy until per-observation variance tracking exists — documented
   simplification), and average recency. Composite thresholds (0.7 High /
   0.4 Moderate, equal 0.25 weighting per factor) are a documented starting
   point, not empirically derived — recalibrate once a second category gives
   something to compare against.
6. **`personalise.ts`** — combines dimension scores with the viewer's weight
   vector. A dimension below `CategoryConfig.minEvidenceRequirements` is
   excluded and its weight redistributed among the remaining eligible
   dimensions (never silently zeroed). If nothing is eligible, the result is
   the neutral midpoint with zero coverage — never a fabricated high or low
   score.
7. **`hardFilters.ts`** — applied before ranking. A missing `Product.specs`
   key for an active filter always **fails** that filter — it never silently
   passes an unknown spec.
8. **`rank.ts`** — stable sort: score desc → original editorial rank →
   productId. Fully deterministic; identical inputs always produce identical
   output.
9. **`explain.ts`** — rank movement and "top factors" are computed from real
   per-dimension contribution deltas against the baseline weights, never
   generic copy. `supportingEvidenceIds` only ever contains ids that were
   actually part of the computation — nothing is ever added for effect.
10. **`sensitivity.ts`** — perturbs each dimension's weight slightly and flags
    any product whose rank swaps as a result, for future "this rank is
    close" UI (not surfaced in the pilot UI yet, but available).

Every function above is pure (no Astro/React/DOM/network/Date.now() defaults)
and unit-tested against clearly-synthetic fixtures in `__fixtures__/` —
**never published as real content**. See the 37 tests across
`src/lib/ranking/*.test.ts` (`npm run test`).

## Category config: air fryers

`src/data/ranking/categories/air-fryers.ts`. Eight dimensions (cooking
performance, cooking consistency, capacity suitability, energy efficiency,
ease of cleaning, ease of use, reliability, value — the last derived, see
above). Five presets (Overall, Best quality, Best value, Most reliable,
Family size). Two hard filters (drawer/zone count, budget).

`brand_service_reputation` (Trustpilot-style aftercare signal) is wired to
**only** the `reliability` dimension's `applicableSourceTypes` — enforced as
data, not a scattered runtime check, so it can never score a performance
dimension (the brief's explicit constraint).

## Evidence sourcing — compliance

Evidence is genuinely researched (web search/fetch across specialist
publications, manufacturer spec sheets, forums, verified customer feedback,
retailer pricing), never synthetic, with a real retrievable URL on every
`Source`.

**YouTube evidence**: the rights question for `scripts/youtube_research.py`
(yt-dlp auto-captions) was resolved by the site owner on 2026-12-14 (see
`docs/AUDIT.md`). The pipeline was run for air fryers via 11 targeted
searches; only 3 of the 11 videos found actually had downloadable captions
(most channels don't enable them) — those 3 were read in full and 11 real
`youtube_review` observations were added across Philips NA555/09, Cuisinart
Tri Zone, and Tefal Easy Fry Pizza, each citing the real video URL. One
(Candid Clara's Cuisinart review) surfaced a genuinely new, significant
finding — recurring faults (noise, a flickering power light, a slow-heating
drawer) — that meaningfully corrected Cuisinart's reliability score down from
an artificially perfect 100 (based only on a brand-wide Trustpilot aftercare
rating) to a more honest ~55, with coverage roughly doubling. `extractedRanking`
was filled in on the 3 analysed videos in `data/youtube-research/air-fryers.json`
(`null` position, since these are single-product reviews, not ranked
roundups) and `scripts/youtube_insights.py air-fryers` correctly reports the
other 8 as "not yet analyzed" rather than guessing at their content.

Search-ranking/sales-popularity/affiliate-spend never determine a score —
there is no code path that could even read that data into the scoring
functions above. A `Source.sponsorshipStatus` of `"sponsored"` is heavily
discounted, never excluded outright (still informative, just less trusted).

## Frontend (`src/components/replit/RankingBoard.tsx`)

Everything new is gated on the `ranking` prop (present only for
`best-air-fryers-uk`, via `RankingList.astro`'s `RANKING_REGISTRY` lookup):

- The 3-button legacy sort row is replaced by a preset bar
  (`category.presets`) only when `ranking` is set; otherwise unchanged.
- A hard-filter row reuses the existing `gh-filter-box`/`gh-pills`/`gh-pill`
  pattern verbatim (same as `HomeDiscovery.tsx`/`GuidesDirectory.tsx`) — no
  new UI pattern invented.
- "Customise weighting" is a collapsed-by-default panel of per-dimension
  sliders (progressive disclosure, per the brief).
- Each `ProductCard` gains a confidence badge (deliberately **not** styled
  like the star rating — no `Star` icon, separate `.gr-confidence` colours)
  and a 4th "Why this rank" tab alongside the existing Verdict/Pros/Cons tabs.
- `CompareModal` gets one optional extra row when ranking data is present.
- Preferences persist via `src/lib/rankingPrefsStore.ts` (localStorage,
  per-guide key) — not the URL.

## Known limitations / explicit assumptions (documented, not hidden)

- Qualitative (free-text, non-numeric) evidence observations are stored and
  citable but do not feed the numeric dimension average — only observations
  with a structured numeric `value` do. This avoids inventing a number from
  prose; it means thin-but-real evidence can show as low coverage even when
  a qualitative finding exists.
- `"minmax"` and `"ordinal-scale"` normalisation currently share one
  implementation (linear rescale across the guide's products). `"zscore-
  clamped"` is implemented and tested but unused by any air-fryer dimension
  today.
- Confidence's "agreement" factor uses a dimension's own coverage as a proxy
  until per-observation variance tracking is added.
- `computeValueDimension()` uses a simple equal-weighted average of the
  other dimension scores as "performance" — not a configurable sub-weighting.
- Evidence depth per product is realistic for a pilot, not exhaustive — some
  dimensions on some products will correctly show `Limited` confidence. That
  is the honest result of the actual evidence found, not a bug.

## Not done yet (explicitly out of scope for this pilot)

- A second category (validation step, per the brief, before any wider
  rollout).
- Natural-language preference input (the engine's `WeightVector`/hard-filter
  shape is already a plain-data interface a future NL layer could populate —
  no runtime LLM dependency exists or is planned for the ranking engine
  itself).
- Per-observation source-URL citations in the explainability UI (currently
  shows a count + last-researched date, not deep links to each source).
- Individual publisher-level preference weighting (brief's "eventually").
