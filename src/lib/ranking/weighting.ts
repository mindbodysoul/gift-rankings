import type { CategoryConfig, DimensionDefinition, EvidenceObservation, Source, VerificationStatus } from "../../data/ranking/types";

// Classic empirical-Bayes-style shrinkage: a sample of 5 reviews should
// count for much less than a sample of 500, without needing a separate
// "sample too small, discard" cutoff. K is the "pseudo-sample size" of our
// scepticism — chosen as a round number, not tuned against data we don't
// have yet; revisit once real sample sizes come in from research.
const SAMPLE_SHRINKAGE_K = 20;

function sponsorshipFactor(status: Source["sponsorshipStatus"]): number {
  if (status === "independent") return 1;
  if (status === "unknown") return 0.7;
  return 0.3; // sponsored
}

function primaryResearchFactor(isPrimaryResearch: boolean): number {
  return isPrimaryResearch ? 1 : 0.6;
}

function verificationFactor(status: VerificationStatus): number {
  if (status === "verified") return 1;
  if (status === "unverified") return 0.7;
  return 0; // disputed — excluded from scoring; surfaced separately as a disagreement in explainability
}

function sampleSizeFactor(sampleSize: number | undefined): number {
  if (sampleSize === undefined) return 1;
  return sampleSize / (sampleSize + SAMPLE_SHRINKAGE_K);
}

// Evidence tied to a specific colour/regional variant is still informative
// for the base product, just slightly less directly applicable.
function modelMatchFactor(modelVariant: string | undefined): number {
  return modelVariant ? 0.85 : 1;
}

function monthsBetween(from: Date, to: Date): number {
  const msPerMonth = (365.25 / 12) * 24 * 60 * 60 * 1000;
  return (to.getTime() - from.getTime()) / msPerMonth;
}

export function recencyFactor(publishedDate: string, now: Date, halfLifeMonths: number): number {
  if (halfLifeMonths <= 0) return 1;
  const ageMonths = Math.max(0, monthsBetween(new Date(publishedDate), now));
  return Math.pow(0.5, ageMonths / halfLifeMonths);
}

// The combined weight of one observation toward one product's one dimension
// score. Dimension-specific source credibility (config.sourceCredibility) is
// the dominant factor; everything else is a discount on top of it, never a
// boost — so an observation can never weigh more than its source type's
// baseline credibility for this dimension allows.
export function weightForObservation(
  obs: EvidenceObservation,
  source: Source,
  dimension: DimensionDefinition,
  config: CategoryConfig,
  now: Date
): number {
  const baseCredibility = config.sourceCredibility[source.type]?.[dimension.id] ?? 0;
  if (baseCredibility <= 0) return 0;

  return (
    baseCredibility *
    sponsorshipFactor(source.sponsorshipStatus) *
    primaryResearchFactor(source.isPrimaryResearch) *
    recencyFactor(obs.publishedDate, now, dimension.recencyHalfLifeMonths) *
    sampleSizeFactor(obs.sampleSize) *
    verificationFactor(obs.verificationStatus) *
    modelMatchFactor(obs.modelVariant)
  );
}
