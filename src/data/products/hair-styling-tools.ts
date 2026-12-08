import type { Product } from "../types";
import data from "../../content/products/hair-styling-tools.json";

export const hairStylingToolProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
