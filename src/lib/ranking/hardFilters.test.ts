import { describe, expect, it } from "vitest";
import { applyHardFilters } from "./hardFilters";
import { testCategory } from "./__fixtures__/syntheticCategory";

describe("applyHardFilters", () => {
  const items = [
    { productId: "has-wifi", specs: { hasWifi: true }, priceRange: "£250–£300" },
    { productId: "no-wifi", specs: { hasWifi: false }, priceRange: "£80–£90" },
    { productId: "unknown-wifi", priceRange: "£80–£90" }, // specs entirely absent
  ];

  it("respects an active hard filter, excluding non-matching products", () => {
    const passing = applyHardFilters(items, { "has-wifi": true }, testCategory.hardFilters);
    expect(passing).toEqual(["has-wifi"]);
  });

  it("never lets an unknown spec silently satisfy a hard requirement", () => {
    const passing = applyHardFilters(items, { "has-wifi": true }, testCategory.hardFilters);
    expect(passing).not.toContain("unknown-wifi");
  });

  it("passes everything through when no filter is active", () => {
    const passing = applyHardFilters(items, {}, testCategory.hardFilters);
    expect(passing).toHaveLength(3);
  });

  it("applies a price-max filter against the product's price range", () => {
    const passing = applyHardFilters(items, { budget: 100 }, testCategory.hardFilters);
    expect(passing.sort()).toEqual(["no-wifi", "unknown-wifi"]);
  });
});
