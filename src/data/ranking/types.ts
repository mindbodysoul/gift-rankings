// Evidence & personalisation ranking engine — core types.
//
// Framework-agnostic: no Astro/React/DOM imports here. The same types and the
// pure functions in src/lib/ranking/ run identically at build time and
// client-side. See RANKING_ENGINE.md for the full architecture writeup.

export type SourceType =
  | "independent_lab_test"
  | "editorial_review"
  | "youtube_review"
  | "customer_feedback"
  | "forum_discussion"
  | "manufacturer_spec"
  | "brand_service_reputation"
  | "retailer_pricing";

export interface Source {
  id: string;
  type: SourceType;
  publisherName: string;
  url?: string;
  isIndependent: boolean;
  // Original testing/data vs. derivative commentary on someone else's findings
  // (e.g. a roundup article restating a lab's numbers). Derivative sources are
  // still useful for corroboration but must never be weighted as if they were
  // a second independent data point — see duplicationGroupId below.
  isPrimaryResearch: boolean;
  sponsorshipStatus: "independent" | "sponsored" | "unknown";
}

export type EvidencePolarity = "positive" | "negative" | "neutral";
export type VerificationStatus = "verified" | "unverified" | "disputed";

export interface EvidenceObservation {
  id: string;
  productId: string;
  // A specific colour/regional SKU variant sharing the base productId, when a
  // finding is variant-specific (e.g. a capacity difference between colourways).
  modelVariant?: string;
  sourceId: string;
  dimensionId: string;
  kind: "measurement" | "rating" | "qualitative" | "claim";
  value: number | string | boolean;
  unit?: string;
  methodology?: string;
  polarity: EvidencePolarity;
  publishedDate: string; // ISO date the source published this
  retrievedDate: string; // ISO date we captured/verified it
  sampleSize?: number;
  transcriptTimestamp?: string; // mm:ss, when sourced from a timestamped recording
  // Observations sharing a duplicationGroupId are the same underlying finding
  // syndicated across multiple outlets (or a manufacturer claim repeated
  // verbatim by several retailers) — collapsed to one before weighting so
  // re-reporting the same fact several times can't inflate a score.
  duplicationGroupId?: string;
  verificationStatus: VerificationStatus;
  limitations?: string;
}

export interface DimensionDefinition {
  id: string;
  label: string;
  description: string;
  dataType: "numeric" | "ordinal" | "boolean";
  unit?: string;
  higherIsBetter: boolean;
  normalisation: "minmax" | "zscore-clamped" | "ordinal-scale";
  // Evidence older than this decays toward irrelevance for this specific
  // dimension — e.g. durability decays slowly, price decays fast.
  recencyHalfLifeMonths: number;
  minEvidenceForFullConfidence: number;
  // Gates which source types are even eligible for this dimension — this is
  // where "Trustpilot business ratings must never rate an individual
  // product's performance" gets enforced as data: brand_service_reputation
  // only ever appears here on a reliability/aftercare-type dimension.
  applicableSourceTypes: SourceType[];
  // "Value for money" must reflect performance relative to cost, not just
  // the lowest price — so it is never scored from its own evidence pool.
  // computeValueDimension() (src/lib/ranking/dimensionScore.ts) derives it
  // from the product's other dimension scores and verified price instead;
  // dimensionCredibility/applicableSourceTypes above are unused when this
  // is true (kept populated anyway for schema completeness/future reuse).
  isDerived?: boolean;
  // Direction for "measurement"-kind observations' raw numeric value only
  // (e.g. wattage, running cost) — ignores the observation's own polarity,
  // since a raw physical reading isn't itself a judgement call. Defaults to
  // "higher-is-better" (e.g. litres of capacity). "rating"/"qualitative"
  // observations are unaffected — their polarity already encodes direction.
  measurementDirection?: "higher-is-better" | "lower-is-better";
}

// dimensionId -> weight. Callers normalise to sum to 1 before combining.
export type WeightVector = Record<string, number>;

export interface PresetDefinition {
  id: string;
  label: string;
  description: string;
  weights: WeightVector;
}

export interface HardFilterDefinition {
  id: string;
  label: string;
  kind: "spec-equals" | "spec-gte" | "spec-boolean" | "price-max";
  // Product.specs key this reads, for every kind except price-max.
  specKey?: string;
  options?: Array<{ value: string | number | boolean; label: string }>;
}

export interface CategoryConfig {
  id: string;
  label: string;
  dimensions: DimensionDefinition[];
  defaultWeights: WeightVector;
  presets: PresetDefinition[];
  hardFilters: HardFilterDefinition[];
  // SourceType -> dimensionId -> credibility (0-1). Credibility is
  // dimension-specific by design: manufacturer specs are authoritative for
  // physical dimensions, far less so for real-world reliability.
  sourceCredibility: Record<SourceType, Record<string, number>>;
  // dimensionId -> minimum weighted evidence coverage (0-1) before that
  // dimension is allowed to contribute to a personalised score at all.
  minEvidenceRequirements: Record<string, number>;
}

export interface DimensionScore {
  dimensionId: string;
  score: number; // 0-100, normalised within the category's own scale
  coverage: number; // 0-1 weighted-evidence coverage backing this score
  observationIds: string[]; // post-dedup representative observations used
}

export interface ConfidenceResult {
  level: "High" | "Moderate" | "Limited";
  explanation: string;
  factors: {
    coverage: number; // 0-1
    sourceDiversity: number; // 0-1, distinct independent sources contributing
    agreement: number; // 0-1, 1 = sources fully agree
    recency: number; // 0-1, freshness of the evidence backing this product
  };
}

export interface RankExplanationFactor {
  dimensionId: string;
  // This dimension's effect on the personalised score vs the Overall preset.
  contributionDelta: number;
}

export interface RankExplanation {
  productId: string;
  originalRank: number;
  personalisedRank: number;
  rankMovement: number; // originalRank - personalisedRank; positive = moved up
  topFactors: RankExplanationFactor[];
  tradeoffs: string[];
  confidence: ConfidenceResult;
  supportingEvidenceIds: string[];
  lastResearchDate: string;
}

export interface PersonalisedRanking {
  productId: string;
  score: number;
  coverage: number;
  explanation: RankExplanation;
}

export interface GuideRankingData {
  category: CategoryConfig;
  sources: Record<string, Source>;
  observations: EvidenceObservation[];
}
