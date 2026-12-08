import type { Product } from "../types";
import data from "../../content/products/air-fryers.json";

export const airFryerProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
