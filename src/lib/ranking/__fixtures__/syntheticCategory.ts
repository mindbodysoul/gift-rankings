import type { CategoryConfig, Source } from "../../../data/ranking/types";

// Clearly-synthetic fixtures for mathematical unit testing ONLY — never
// published as real content. A tiny "test-gadgets" category with just
// enough dimensions/presets/filters to exercise the engine's properties
// without the weight of a real category config.
export const testCategory: CategoryConfig = {
  id: "test-gadgets",
  label: "Test Gadgets",
  dimensions: [
    {
      id: "perf",
      label: "Performance",
      description: "Synthetic test dimension.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 24,
      minEvidenceForFullConfidence: 2,
      applicableSourceTypes: ["editorial_review", "customer_feedback", "independent_lab_test"],
    },
    {
      id: "reliability",
      label: "Reliability",
      description: "Synthetic test dimension.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 36,
      minEvidenceForFullConfidence: 2,
      applicableSourceTypes: ["customer_feedback", "brand_service_reputation", "forum_discussion"],
    },
    {
      id: "value",
      label: "Value",
      description: "Synthetic test dimension.",
      dataType: "numeric",
      higherIsBetter: true,
      normalisation: "minmax",
      recencyHalfLifeMonths: 6,
      minEvidenceForFullConfidence: 1,
      applicableSourceTypes: ["retailer_pricing"],
      isDerived: true,
    },
  ],
  defaultWeights: { perf: 0.5, reliability: 0.3, value: 0.2 },
  presets: [
    { id: "overall", label: "Overall", description: "Baseline.", weights: { perf: 0.5, reliability: 0.3, value: 0.2 } },
    { id: "best-reliability", label: "Most reliable", description: "Reliability-weighted.", weights: { perf: 0.2, reliability: 0.7, value: 0.1 } },
  ],
  hardFilters: [
    { id: "has-wifi", label: "Has wifi", kind: "spec-boolean", specKey: "hasWifi" },
    { id: "budget", label: "Budget", kind: "price-max" },
  ],
  sourceCredibility: {
    independent_lab_test: { perf: 0.9 },
    editorial_review: { perf: 0.8, reliability: 0.5 },
    youtube_review: {},
    customer_feedback: { perf: 0.5, reliability: 0.8 },
    forum_discussion: { reliability: 0.4 },
    manufacturer_spec: {},
    brand_service_reputation: { reliability: 0.5 },
    retailer_pricing: { value: 0.9 },
  },
  minEvidenceRequirements: { perf: 0.3, reliability: 0.3, value: 0 },
};

export const testSources: Record<string, Source> = {
  "src-independent-review": {
    id: "src-independent-review",
    type: "editorial_review",
    publisherName: "Gadget Weekly",
    url: "https://example.test/gadget-weekly",
    isIndependent: true,
    isPrimaryResearch: true,
    sponsorshipStatus: "independent",
  },
  "src-customer-feedback": {
    id: "src-customer-feedback",
    type: "customer_feedback",
    publisherName: "Retailer Reviews",
    isIndependent: true,
    isPrimaryResearch: true,
    sponsorshipStatus: "independent",
  },
  "src-derivative-copy": {
    id: "src-derivative-copy",
    type: "editorial_review",
    publisherName: "Copycat Blog",
    url: "https://example.test/copycat",
    isIndependent: true,
    isPrimaryResearch: false,
    sponsorshipStatus: "independent",
  },
  "src-brand-service": {
    id: "src-brand-service",
    type: "brand_service_reputation",
    publisherName: "Trustpilot",
    isIndependent: true,
    isPrimaryResearch: true,
    sponsorshipStatus: "independent",
  },
  "src-sponsored": {
    id: "src-sponsored",
    type: "editorial_review",
    publisherName: "Sponsored Blog",
    isIndependent: false,
    isPrimaryResearch: true,
    sponsorshipStatus: "sponsored",
  },
  "src-forum": {
    id: "src-forum",
    type: "forum_discussion",
    publisherName: "r/gadgets",
    isIndependent: true,
    isPrimaryResearch: true,
    sponsorshipStatus: "independent",
  },
};
