import type { Product } from "../types";
import data from "../../content/products/coffee-machines.json";

// Source of truth is the JSON file (editable via the Decap CMS admin at /admin).
// Stored as an array there (CMS-friendly); re-indexed by id here for lookups.
export const coffeeMachineProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
