import type { Product } from "../types";
import data from "../../content/products/automatic-watches.json";

export const automaticWatchProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
