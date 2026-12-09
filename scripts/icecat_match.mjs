#!/usr/bin/env node
// Attempts to find a real product image for every item in src/content/products/
// by querying Icecat's free Open Catalog API (https://live.icecat.biz/api,
// shopname=openicecat-live — no account/API key needed for Open Icecat data).
//
// Icecat only matches on an exact Brand + ProductCode (or GTIN/Icecat ID) —
// it does not do fuzzy name search. Our catalog only has consumer-facing
// product names, not manufacturer part numbers, so this script guesses a
// brand and a handful of candidate product codes from each name (bracketed
// model numbers, alphanumeric tokens that look like a real code) and tries
// them against the API.
//
// This is read-only reconnaissance: it writes a report for a human to review
// and never touches src/content/*.json. Treat every "matched" row the same
// way every ASIN on this site has been treated — verify it's actually a
// picture of the right product before using it anywhere.
//
// Usage: node scripts/icecat_match.mjs

import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRODUCTS_DIR = path.join(__dirname, "..", "src", "content", "products");
const OUTPUT_DIR = path.join(__dirname, "output");

const API_BASE = "https://live.icecat.biz/api";
const SHOPNAME = "openicecat-live";
const REQUEST_DELAY_MS = 350;
const MAX_CANDIDATES_PER_PRODUCT = 4;

// Known multi-word or otherwise non-obvious brands in this catalog. Anything
// not listed here falls back to "first word of the name".
const BRAND_OVERRIDES = [
  { prefix: "Le Creuset", brand: "Le Creuset" },
  { prefix: "Joseph Joseph", brand: "Joseph Joseph" },
  { prefix: "Bowers & Wilkins", brand: "Bowers & Wilkins" },
  { prefix: "Jamie Oliver by Tefal", brand: "Tefal" },
  { prefix: "Jamie Oliver", brand: "Tefal" },
  { prefix: "Amazon Basics", brand: "Amazon Basics" },
  { prefix: "WOD Nation", brand: "WOD Nation" },
  { prefix: "Iron Gym", brand: "Iron Gym" },
];

// Tokens that look code-like (letters+digits, or bracketed) but are actually
// spec shorthand, not a model number — excluded from code candidates.
const SPEC_TOKEN = /^\d+(\.\d+)?\s*(gb|tb|mm|cm|ghz|l|"|in)$/i;
const PURE_NUMBER = /^\d+$/;
const CODE_LIKE = /^[A-Za-z0-9][A-Za-z0-9\-/.]{2,}$/;

function extractBrand(name) {
  const override = BRAND_OVERRIDES.find((o) => name.startsWith(o.prefix));
  if (override) return override.brand;
  return name.split(" ")[0];
}

function extractCandidates(name, brand) {
  const candidates = [];

  // Bracketed content first — usually the real model number, e.g.
  // "Shark FlexStyle Air Styler & Hair Dryer (5-in-1, HD441SLUK)"
  const bracketMatches = [...name.matchAll(/\(([^)]+)\)/g)];
  for (const m of bracketMatches) {
    for (const part of m[1].split(",").map((s) => s.trim())) {
      if (part && CODE_LIKE.test(part) && !SPEC_TOKEN.test(part) && !PURE_NUMBER.test(part)) {
        candidates.push(part);
      }
    }
  }

  // Then any remaining whitespace-separated token in the full name that
  // looks like a code rather than a marketing word or a spec shorthand.
  const withoutBrand = name.replace(brand, "").replace(/[(),]/g, " ");
  for (const token of withoutBrand.split(/\s+/).filter(Boolean)) {
    if (
      CODE_LIKE.test(token) &&
      !SPEC_TOKEN.test(token) &&
      !PURE_NUMBER.test(token) &&
      /\d/.test(token) &&
      !candidates.includes(token)
    ) {
      candidates.push(token);
    }
  }

  return candidates.slice(0, MAX_CANDIDATES_PER_PRODUCT);
}

async function queryIcecat(brand, productCode) {
  const url = `${API_BASE}?lang=EN&shopname=${SHOPNAME}&Brand=${encodeURIComponent(brand)}&ProductCode=${encodeURIComponent(productCode)}`;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return { ok: false, status: res.status };
    const json = await res.json();
    if (json?.msg !== "OK" || !json?.data) return { ok: false, status: res.status, msg: json?.msg };
    const image =
      json.data.Image?.HighPic || json.data.Image?.Pic500x500 || json.data.Image?.LowPic || null;
    return {
      ok: Boolean(image),
      title: json.data.GeneralInfo?.Title ?? null,
      image,
    };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadAllProducts() {
  const files = (await readdir(PRODUCTS_DIR)).filter((f) => f.endsWith(".json"));
  const products = [];
  for (const file of files) {
    const raw = await readFile(path.join(PRODUCTS_DIR, file), "utf-8");
    const data = JSON.parse(raw);
    for (const p of data.products) {
      products.push({ ...p, sourceFile: file });
    }
  }
  return products;
}

async function main() {
  const products = await loadAllProducts();
  console.log(`Loaded ${products.length} products from ${PRODUCTS_DIR}`);

  const results = [];
  let matched = 0;

  for (const product of products) {
    const brand = extractBrand(product.name);
    // A verified mpn (src/content/products/*.json) is a real researched
    // identifier, not a guess — always try it first, ahead of the heuristic
    // candidates extracted from the name.
    const candidates = product.mpn
      ? [product.mpn, ...extractCandidates(product.name, brand).filter((c) => c !== product.mpn)]
      : extractCandidates(product.name, brand);

    let match = null;
    const attempts = [];

    for (const code of candidates) {
      const result = await queryIcecat(brand, code);
      attempts.push({ code, ok: result.ok, status: result.status, msg: result.msg });
      await sleep(REQUEST_DELAY_MS);
      if (result.ok) {
        match = { code, title: result.title, image: result.image };
        break;
      }
    }

    if (match) matched += 1;

    const row = {
      id: product.id,
      name: product.name,
      asin: product.asin,
      sourceFile: product.sourceFile,
      brand,
      candidatesTried: attempts,
      match,
    };
    results.push(row);

    const status = match ? `MATCH (${match.code})` : candidates.length ? "no match" : "no candidates";
    console.log(`${status.padEnd(18)} ${product.name}`);
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  const jsonPath = path.join(OUTPUT_DIR, "icecat-matches.json");
  await writeFile(jsonPath, JSON.stringify(results, null, 2));

  const mdLines = [
    "# Icecat image match report",
    "",
    `${matched} of ${products.length} products matched against Icecat's free Open Catalog.`,
    "",
    "Every match is a guess at Brand + a model-number-like token pulled from the",
    "product name — verify each one actually shows the right product before",
    "using the image anywhere (same discipline as every ASIN on this site).",
    "",
    "## Matched",
    "",
  ];
  for (const r of results.filter((r) => r.match)) {
    mdLines.push(`- **${r.name}** (${r.sourceFile}) — matched on \`${r.match.code}\` → ${r.match.title}`);
    mdLines.push(`  - Image: ${r.match.image}`);
  }
  mdLines.push("", "## Not matched", "");
  for (const r of results.filter((r) => !r.match)) {
    const tried = r.candidatesTried.map((a) => a.code).join(", ") || "(no candidates generated)";
    mdLines.push(`- **${r.name}** (${r.sourceFile}) — tried: ${tried}`);
  }

  const mdPath = path.join(OUTPUT_DIR, "icecat-matches.md");
  await writeFile(mdPath, mdLines.join("\n") + "\n");

  console.log(`\n${matched} of ${products.length} matched.`);
  console.log(`Report written to:\n  ${jsonPath}\n  ${mdPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
