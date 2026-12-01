# Gift Rankings

Top 10 gift-guide pages (coffee machines, air fryers, headphones) with Amazon
affiliate links, built as a learning project for Claude Code and Astro.

## Setup

```sh
npm install
npm run dev      # http://localhost:4321
```

## Affiliate setup

Amazon Associates tracking ID is `giftrankingsu-21`, set in
[`src/lib/affiliate.ts`](src/lib/affiliate.ts) — every "Check price on
Amazon" link on the site is built from that one constant, so if the tag
ever changes it only needs updating in one place.

Every page already carries the required Associates disclosure in the
footer ("As an Amazon Associate, this site earns from qualifying
purchases...") — don't remove it, it's a condition of the program.

Links point to an Amazon search for the product name rather than a specific
product URL/ASIN, since exact listings and ASINs can go stale — a search
link stays correct even if a specific listing changes.

## Project structure

```text
src/
├── data/                  # the actual Top 10 content, one file per guide
│   ├── coffee-machines.ts
│   ├── air-fryers.ts
│   └── headphones.ts
├── lib/affiliate.ts        # Amazon tag + link-building helper
├── components/RankingList.astro
├── layouts/BaseLayout.astro
└── pages/
    ├── index.astro
    ├── best-coffee-machines-uk.astro
    ├── best-air-fryers-uk.astro
    └── best-headphones-uk.astro
```

## Adding a new Top 10 guide

See [`.claude/skills/write-ranking`](.claude/skills/write-ranking) — it's a
Claude Code skill that walks through researching a new category and adding
it as a page, following the same structure as the three guides above.
