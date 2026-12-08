import type { Product } from "../types";
import data from "../../content/products/laptops.json";

export const laptopProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
