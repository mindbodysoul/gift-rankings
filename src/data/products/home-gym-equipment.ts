import type { Product } from "../types";
import data from "../../content/products/home-gym-equipment.json";

export const homeGymEquipmentProducts: Record<string, Product> = Object.fromEntries(
  (data.products as Product[]).map((p) => [p.id, p])
);
