import type { Product } from "../types";
import data from "../../content/products/cookware-sets.json";

export const cookwareSetProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
