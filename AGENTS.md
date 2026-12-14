## Ranking engine

A structured evidence/personalisation ranking engine exists as a pilot on the
air-fryers guide only (`src/data/ranking/`, `src/lib/ranking/`). See
[RANKING_ENGINE.md](RANKING_ENGINE.md) before touching evidence data, scoring
math, or `src/components/replit/RankingBoard.tsx`'s `ranking` prop — in
particular the YouTube-sourcing compliance gate, which still applies to this
engine's evidence just as it does to `scripts/youtube_research.py`.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
