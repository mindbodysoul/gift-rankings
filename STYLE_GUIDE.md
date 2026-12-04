# Gift Rankings — Style Guide

Visual identity: an established British mass-market consumer publication
(think *Which?*'s editorial authority, Argos's accessibility, One Clear
Winner's commercial efficiency) — not a contemporary SaaS startup.

**Brand personality**: authoritative, trustworthy, cheerful, accessible,
practical. Established, familiar, useful — not luxurious or "innovative".

This supersedes the previous evergreen/rounded-card visual style. It does
**not** change the data architecture, affiliate compliance, SEO setup, or
responsive design already in place — see [README.md](README.md) and
[.claude/skills/write-ranking/SKILL.md](.claude/skills/write-ranking/SKILL.md)
for those.

## Colour palette

| Token | Hex | Use |
|---|---|---|
| Primary royal blue | `#17468C` | Navigation, section headers, badges, links, star ratings |
| Sunflower yellow | `#F6B900` | Commercial CTAs (buy buttons) **only** |
| Primary text | `#202020` | Body copy, headings |
| Secondary text | `#555555` | Metadata, captions, muted copy |
| Background | `#FFFFFF` | Page and card background — always pure white, no tints |
| Borders | `#D9D9D9` | Card borders, dividers |
| Positive indicator | `#187548` | Pros, corroboration/trust notes |

No other colours. No gradients. There is no defined "negative" colour — cons
use secondary text grey, not red, since red isn't in the palette.

## Typography

`'Source Sans 3', Arial, Helvetica, sans-serif` everywhere. Headlines are
bold and conventional — editorial, not stylised. No light/thin weights for
headings.

One deliberate exception: the header logo (`public/logo.png`, with
`public/favicon.png` cropped from the same source) is a supplied image asset
— a gift box with a yellow bow and a serif "Gift Rankings" wordmark baked in
— used verbatim via `<img>`, not recreated in CSS/SVG. Nothing else on the
site uses a serif face; this is scoped to the one supplied logo file.

## Layout rules

- Pure white backgrounds only — no pastel tints, no off-white cards.
- Maximum border radius: **4px**, applied sparingly. No pill shapes.
- No floating/shadowed cards — borders (`#D9D9D9`, 1px) define edges, not
  `box-shadow`.
- No glassmorphism, gradients, or decorative animation/transitions beyond a
  simple colour change on hover.
- Navigation bar and page-level section headers (e.g. the "Top 10 X"
  banner) use solid primary blue with white text.
- Yellow is reserved for the buy button. Badges, ratings, and links use
  blue. Nothing else is yellow.
- Product comparisons are compact and information-dense: tight line-height,
  minimal padding, no excess whitespace "for breathing room."

## Ratings

The supplied logo asset (see Typography) uses a yellow ribbon on its gift-box
icon — the one deliberate exception to "yellow is for CTAs only," since it's a
fixed brand asset, not a UI element. Badges and star ratings elsewhere on the
site stay blue; this exception doesn't extend to any of them.

A 0–5 star editorial confidence rating, rendered in primary blue (not
yellow — yellow is reserved for CTAs). This is **not** a lab-measured
score; the "How we rank" note on every page says so explicitly and must
never be removed or watered down into something that implies real testing.

## Badges

One short category label per item (e.g. "Best Overall", "Best Value"),
solid blue background, white text, 4px max radius, no pill shape (a
rectangle, not a stadium shape).

## Corroboration notes

Shown only when genuinely backed by `data/youtube-research/` cross-
referencing (see the skill doc) — green (`#187548`) text, no background
fill, prefixed with a checkmark.

## Product photography

Real product photography is the goal, sourced legitimately:

- **Amazon Product Advertising API** is the correct long-term source, but
  it requires 3 qualifying sales within 180 days of joining Associates —
  **not available yet** on a brand-new account (verified against Amazon's
  current PA-API eligibility rules).
- **Near-term path**: grab image URLs manually via Amazon Associates
  Central's SiteStripe toolbar while logged in and browsing a product —
  no new signup needed, just a few minutes per product.
- Each `GiftItem` has an optional `imageUrl` field (`src/data/types.ts`).
  When set, `RankingList.astro` renders the real photo. When unset, no
  placeholder box is shown — an empty grey rectangle looks worse and less
  credible than simply omitting the image until a real one exists.
- Never scrape or hotlink a product photo from a review site, retailer
  other than Amazon, or image search — no clear rights to reproduce it.

## Accessibility

WCAG AA contrast minimum throughout. Verified pairings:
- `#202020` / `#555555` text on `#FFFFFF` — passes AA comfortably.
- White text on `#17468C` — passes AA.
- `#202020` text on `#F6B900` (buy button) — passes AA; **never** white
  text on the yellow button, that combination fails contrast.
