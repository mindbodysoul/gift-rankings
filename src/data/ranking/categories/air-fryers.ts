import type { CategoryConfig } from "../types";

// Air fryers — pilot category for the evidence/personalisation engine.
//
// Dimension-specific source credibility (per RANKING_ENGINE.md): a source
// type's trustworthiness varies by what it's being asked to speak to.
// Manufacturer specs are near-authoritative for capacity/wattage (they're
// just stating a physical fact) but low-credibility for cooking performance
// (self-interested marketing copy). brand_service_reputation (e.g. a
// Trustpilot business rating) is deliberately only wired to "reliability" —
// it must never score an individual product's cooking performance.
export const airFryersCategory: CategoryConfig = {
  id: "air-fryers",
  label: "Air Fryers",
  dimensions: [
    {
      id: "cooking-performance",
      label: "Cooking performance",
      description: "How well it actually cooks: crisping, browning, even results across the basket.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 24,
      minEvidenceForFullConfidence: 3,
      applicableSourceTypes: ["independent_lab_test", "editorial_review", "youtube_review", "customer_feedback", "forum_discussion", "manufacturer_spec"],
    },
    {
      id: "cooking-consistency",
      label: "Cooking consistency",
      description: "Repeatable results batch to batch, and even cooking without manual shaking/rotation.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 24,
      minEvidenceForFullConfidence: 3,
      applicableSourceTypes: ["independent_lab_test", "editorial_review", "youtube_review", "customer_feedback", "forum_discussion"],
    },
    {
      id: "capacity-suitability",
      label: "Capacity suitability",
      description: "How well the usable (not nominal) capacity suits typical UK household sizes.",
      dataType: "numeric",
      unit: "litres",
      higherIsBetter: true,
      normalisation: "minmax",
      // A litre figure is a fixed physical fact — it doesn't go stale.
      recencyHalfLifeMonths: 60,
      minEvidenceForFullConfidence: 2,
      applicableSourceTypes: ["manufacturer_spec", "editorial_review", "customer_feedback"],
    },
    {
      id: "energy-efficiency",
      label: "Energy efficiency",
      description: "Running cost per typical meal relative to an oven, at current wattage/time specs.",
      dataType: "numeric",
      unit: "W",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 60,
      minEvidenceForFullConfidence: 2,
      applicableSourceTypes: ["manufacturer_spec", "independent_lab_test", "editorial_review"],
      // Every unit used for this dimension (W, kWh, pence/hour) is a
      // consumption/cost measure - lower is definitionally more efficient,
      // regardless of how an individual observation's polarity was tagged.
      measurementDirection: "lower-is-better",
    },
    {
      id: "ease-of-cleaning",
      label: "Ease of cleaning",
      description: "Dishwasher-safe parts, basket-release design, how much baked-on residue sticks.",
      dataType: "ordinal",
      higherIsBetter: true,
      normalisation: "ordinal-scale",
      recencyHalfLifeMonths: 36,
      minEvidenceForFullConfidence: 3,
      applicableSourceTypes: ["editorial_review", "youtube_review", "customer_feedback", "forum_discussion"],
    },
    {
      id: "ease-of-use",
      label: "Ease of use",
      description: "How intuitive the controls and presets are, with no manual required.",
      dataType: "ordinal",
      higherIsBetter: true,
      normalisation: "ordinal-scale",
      recencyHalfLifeMonths: 36,
      minEvidenceForFullConfidence: 3,
      applicableSourceTypes: ["editorial_review", "youtube_review", "customer_feedback", "forum_discussion"],
    },
    {
      id: "reliability",
      label: "Reliability",
      description: "Long-term fault rate and how the brand handles faults when they happen.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      // Long-term ownership evidence stays informative for years.
      recencyHalfLifeMonths: 48,
      minEvidenceForFullConfidence: 4,
      applicableSourceTypes: ["independent_lab_test", "editorial_review", "customer_feedback", "forum_discussion", "brand_service_reputation"],
    },
    {
      id: "value",
      label: "Value for money",
      description: "Performance relative to cost within this category, not simply the lowest price.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 6,
      minEvidenceForFullConfidence: 1,
      applicableSourceTypes: ["retailer_pricing"],
      // Derived at score time from the product's own other dimension scores
      // and verified price — see computeValueDimension() in
      // src/lib/ranking/dimensionScore.ts. Never scored from its own
      // evidence pool, so it can't be gamed by a single "cheap!" observation.
      isDerived: true,
    },
  ],
  defaultWeights: {
    "cooking-performance": 0.2,
    "cooking-consistency": 0.12,
    "capacity-suitability": 0.1,
    "energy-efficiency": 0.06,
    "ease-of-cleaning": 0.1,
    "ease-of-use": 0.1,
    reliability: 0.17,
    value: 0.15,
  },
  presets: [
    {
      id: "overall",
      label: "Overall",
      description: "Our balanced, editorial default — the same weighting behind the main rank order.",
      weights: {
        "cooking-performance": 0.2,
        "cooking-consistency": 0.12,
        "capacity-suitability": 0.1,
        "energy-efficiency": 0.06,
        "ease-of-cleaning": 0.1,
        "ease-of-use": 0.1,
        reliability: 0.17,
        value: 0.15,
      },
    },
    {
      id: "best-quality",
      label: "Best quality",
      description: "Weighted toward cooking performance and consistency above price.",
      weights: {
        "cooking-performance": 0.3,
        "cooking-consistency": 0.2,
        "capacity-suitability": 0.08,
        "energy-efficiency": 0.05,
        "ease-of-cleaning": 0.08,
        "ease-of-use": 0.07,
        reliability: 0.17,
        value: 0.05,
      },
    },
    {
      id: "best-value",
      label: "Best value",
      description: "Weighted toward performance relative to cost.",
      weights: {
        "cooking-performance": 0.15,
        "cooking-consistency": 0.08,
        "capacity-suitability": 0.08,
        "energy-efficiency": 0.09,
        "ease-of-cleaning": 0.06,
        "ease-of-use": 0.06,
        reliability: 0.08,
        value: 0.4,
      },
    },
    {
      id: "most-reliable",
      label: "Most reliable",
      description: "Weighted toward long-term fault rate and brand service.",
      weights: {
        "cooking-performance": 0.15,
        "cooking-consistency": 0.1,
        "capacity-suitability": 0.05,
        "energy-efficiency": 0.05,
        "ease-of-cleaning": 0.08,
        "ease-of-use": 0.07,
        reliability: 0.45,
        value: 0.05,
      },
    },
    {
      id: "family-size",
      label: "Family size",
      description: "Weighted toward usable capacity and consistent results across a full basket.",
      weights: {
        "cooking-performance": 0.15,
        "cooking-consistency": 0.2,
        "capacity-suitability": 0.35,
        "energy-efficiency": 0.02,
        "ease-of-cleaning": 0.1,
        "ease-of-use": 0.03,
        reliability: 0.1,
        value: 0.05,
      },
    },
  ],
  hardFilters: [
    {
      id: "drawer-count",
      label: "Drawer / zone count",
      kind: "spec-equals",
      specKey: "drawerCount",
      options: [
        { value: 1, label: "Single drawer" },
        { value: 2, label: "Dual zone / dual drawer" },
        { value: 3, label: "Triple zone" },
      ],
    },
    {
      id: "budget",
      label: "Budget",
      kind: "price-max",
      options: [
        { value: 150, label: "Up to £150" },
        { value: 200, label: "Up to £200" },
        { value: 300, label: "Up to £300" },
      ],
    },
  ],
  sourceCredibility: {
    independent_lab_test: {
      "cooking-performance": 0.95,
      "cooking-consistency": 0.9,
      "energy-efficiency": 0.9,
      "capacity-suitability": 0.6,
      reliability: 0.5,
    },
    editorial_review: {
      "cooking-performance": 0.75,
      "cooking-consistency": 0.7,
      "capacity-suitability": 0.6,
      "energy-efficiency": 0.55,
      "ease-of-cleaning": 0.75,
      "ease-of-use": 0.75,
      reliability: 0.55,
    },
    // Defined for forward compatibility only — zero real observations use
    // this source type in this pilot's dataset. See RANKING_ENGINE.md.
    youtube_review: {
      "cooking-performance": 0.6,
      "cooking-consistency": 0.55,
      "ease-of-cleaning": 0.6,
      "ease-of-use": 0.65,
      reliability: 0.4,
    },
    customer_feedback: {
      "cooking-performance": 0.55,
      "cooking-consistency": 0.6,
      "capacity-suitability": 0.65,
      "ease-of-cleaning": 0.7,
      "ease-of-use": 0.75,
      reliability: 0.8,
    },
    forum_discussion: {
      "cooking-performance": 0.45,
      "cooking-consistency": 0.5,
      "ease-of-cleaning": 0.55,
      "ease-of-use": 0.55,
      reliability: 0.65,
    },
    manufacturer_spec: {
      "capacity-suitability": 0.95,
      "energy-efficiency": 0.85,
      "cooking-performance": 0.3,
    },
    // Aftercare/brand-service signal only — never a performance dimension.
    brand_service_reputation: {
      reliability: 0.5,
    },
    retailer_pricing: {
      value: 0.9,
    },
  },
  minEvidenceRequirements: {
    "cooking-performance": 0.3,
    "cooking-consistency": 0.3,
    "capacity-suitability": 0.3,
    "energy-efficiency": 0.3,
    "ease-of-cleaning": 0.3,
    "ease-of-use": 0.3,
    reliability: 0.25,
    value: 0,
  },
};
