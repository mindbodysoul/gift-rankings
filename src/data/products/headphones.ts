import type { Product } from "../types";
import data from "../../content/products/headphones.json";

export const headphoneProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
