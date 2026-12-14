import type { HardFilterDefinition } from "../../data/ranking/types";
import { parseMinPrice } from "../budget";

export interface FilterableItem {
  productId: string;
  specs?: Record<string, string | number | boolean>;
  priceRange: string;
}

// Hard constraints are applied before ranking, not as a post-hoc sort tweak.
// An item missing the spec a filter reads always FAILS that filter — an
// unknown drawer count, say, never silently counts as "dual zone."
export function applyHardFilters(items: FilterableItem[], selected: Record<string, string | number | boolean>, filters: HardFilterDefinition[]): string[] {
  return items.filter((item) => filters.every((filter) => passesFilter(item, selected[filter.id], filter))).map((item) => item.productId);
}

function passesFilter(item: FilterableItem, selectedValue: string | number | boolean | undefined, filter: HardFilterDefinition): boolean {
  if (selectedValue === undefined) return true; // this filter isn't active

  if (filter.kind === "price-max") {
    return parseMinPrice(item.priceRange) <= Number(selectedValue);
  }

  const specValue = item.specs?.[filter.specKey ?? ""];
  if (specValue === undefined) return false; // unknown spec never silently satisfies a hard requirement

  if (filter.kind === "spec-equals") return specValue === selectedValue;
  if (filter.kind === "spec-gte") return Number(specValue) >= Number(selectedValue);
  if (filter.kind === "spec-boolean") return Boolean(specValue) === Boolean(selectedValue);
  return true;
}
