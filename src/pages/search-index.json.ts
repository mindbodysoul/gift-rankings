import type { APIRoute } from "astro";
import { publishedGuides } from "../data/guides";
import { coffeeMachineProducts } from "../data/products/coffee-machines";
import { airFryerProducts } from "../data/products/air-fryers";
import { headphoneProducts } from "../data/products/headphones";
import { resolveGuide } from "../lib/resolveGuide";

const catalogsBySlug: Record<string, Record<string, any>> = {
  "best-coffee-machines-uk": coffeeMachineProducts,
  "best-air-fryers-uk": airFryerProducts,
  "best-headphones-uk": headphoneProducts,
};

export interface SearchEntry {
  type: "guide" | "product";
  label: string;
  href: string;
  context?: string; // e.g. the guide title, for a product entry
}

export const GET: APIRoute = () => {
  const entries: SearchEntry[] = [];

  for (const page of publishedGuides) {
    entries.push({
      type: "guide",
      label: page.title,
      href: `reviews/${page.slug}`,
    });

    const catalog = catalogsBySlug[page.slug];
    if (catalog) {
      for (const item of resolveGuide(page, catalog)) {
        entries.push({
          type: "product",
          label: item.name,
          href: `reviews/${page.slug}#${item.id}`,
          context: page.title,
        });
      }
    }
  }

  return new Response(JSON.stringify(entries), {
    headers: { "Content-Type": "application/json" },
  });
};
