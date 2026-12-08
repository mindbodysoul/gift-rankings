import type { Product } from "../types";
import data from "../../content/products/pizza-ovens.json";

export const pizzaOvenProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
