#!/usr/bin/env node
// Applies manually-sourced image URLs from a filled-in CSV (see
// scripts/output/image-template.csv) into src/content/products/*.json.
//
// CSV columns: category_file, id, name, asin, existing_imageUrl, imageUrl
// Only rows where the `imageUrl` column is non-empty are applied; everything
// else (name/asin/existing_imageUrl) is there for your reference while you
// fill it in and is otherwise ignored.
//
// Usage: node scripts/apply_images.mjs [path/to/filled.csv]
// Defaults to scripts/output/image-template.csv

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRODUCTS_DIR = path.join(__dirname, "..", "src", "content", "products");
const csvPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, "output", "image-template.csv");

// Minimal CSV parser - fine here since none of our fields contain commas,
// but still respects quoted fields in case a name ever does.
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const headers = splitLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = splitLine(line);
    const row = {};
    headers.forEach((h, i) => (row[h] = cells[i] ?? ""));
    return row;
  });
}

function splitLine(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      cells.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  cells.push(cur);
  return cells;
}

async function main() {
  const csvText = await readFile(csvPath, "utf-8");
  const rows = parseCsv(csvText).filter((r) => r.imageUrl && r.imageUrl.trim());

  if (rows.length === 0) {
    console.log(`No rows with a filled-in imageUrl found in ${csvPath}.`);
    return;
  }

  const byFile = new Map();
  for (const row of rows) {
    if (!byFile.has(row.category_file)) byFile.set(row.category_file, []);
    byFile.get(row.category_file).push(row);
  }

  let applied = 0;
  for (const [category, fileRows] of byFile) {
    const filePath = path.join(PRODUCTS_DIR, `${category}.json`);
    const data = JSON.parse(await readFile(filePath, "utf-8"));
    const rowById = new Map(fileRows.map((r) => [r.id, r.imageUrl.trim()]));

    data.products = data.products.map((p) => {
      const url = rowById.get(p.id);
      if (!url) return p;
      applied += 1;
      // Preserve key order: insert imageUrl right after asin/mpn if present,
      // otherwise after id/name, for readable diffs.
      const next = {};
      let inserted = false;
      for (const [k, v] of Object.entries(p)) {
        next[k] = v;
        if ((k === "mpn" || k === "asin") && !inserted) {
          next.imageUrl = url;
          inserted = true;
        }
      }
      if (!inserted) next.imageUrl = url;
      return next;
    });

    await writeFile(filePath, JSON.stringify(data, null, 2) + "\n");
  }

  console.log(`Applied ${applied} image URL(s) across ${byFile.size} file(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
