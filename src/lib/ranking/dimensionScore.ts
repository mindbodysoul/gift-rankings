import type { CategoryConfig, DimensionDefinition, DimensionScore, EvidenceObservation, Source } from "../../data/ranking/types";
import { dedupeByGroup } from "./duplication";
import { weightForObservation } from "./weighting";

interface RawAggregate {
  raw: number | null; // weighted average in the dimension's native scale; null = no eligible evidence
  weightTotal: number;
  observationIds: string[];
}

// Stage 1: collapse one product's eligible evidence for one dimension into a
// single weighted raw value, still in the dimension's own scale (litres,
// watts, or an authored 0-100 editorial judgement for qualitative
// dimensions — see RANKING_ENGINE.md on why only observations with a
// structured numeric `value` feed the numeric aggregate; free-text-only
// observations still count toward coverage/citations via resolveEvidence,
// just not this average).
function aggregateRaw(
  productId: string,
  dimension: DimensionDefinition,
  observations: EvidenceObservation[],
  sources: Record<string, Source>,
  config: CategoryConfig,
  now: Date
): RawAggregate {
  const candidates = observations.filter(
    (o) => o.productId === productId && o.dimensionId === dimension.id && o.verificationStatus !== "disputed"
  );
  const deduped = dedupeByGroup(candidates, sources);

  let weightedSum = 0;
  let weightTotal = 0;
  const observationIds: string[] = [];

  for (const obs of deduped) {
    if (typeof obs.value !== "number") continue; // qualitative/string evidence: cited elsewhere, not numerically averaged
    const source = sources[obs.sourceId];
    if (!source) continue; // referential integrity is enforced in resolveEvidence(); defensive skip here
    const weight = weightForObservation(obs, source, dimension, config, now);
    if (weight <= 0) continue;
    const signedValue = valueSign(obs, dimension) * obs.value;
    weightedSum += signedValue * weight;
    weightTotal += weight;
    observationIds.push(obs.id);
  }

  return { raw: weightTotal > 0 ? weightedSum / weightTotal : null, weightTotal, observationIds };
}

// A "measurement"-kind value (a raw physical reading like wattage or
// running cost) isn't itself a judgement call, so its direction comes from
// the dimension's measurementDirection, never the observation's polarity.
// "rating"/"qualitative" values are already an editorial judgement, so
// their own polarity decides the sign, exactly as before.
function valueSign(obs: EvidenceObservation, dimension: DimensionDefinition): 1 | -1 {
  if (obs.kind === "measurement") {
    return dimension.measurementDirection === "lower-is-better" ? -1 : 1;
  }
  return obs.polarity === "negative" ? -1 : 1;
}

function minMaxTo100(values: number[], value: number): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 50; // every product scored identically — no basis to differentiate
  return ((value - min) / (max - min)) * 100;
}

function zScoreClampedTo100(values: number[], value: number): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev === 0) return 50;
  const z = Math.max(-2, Math.min(2, (value - mean) / stdDev));
  return ((z + 2) / 4) * 100;
}

// Stage 2 + assembly: normalise raw values across every product in the guide
// (so "7 litres" becomes a comparable 0-100 score relative to this
// category's actual range) and attach coverage. A product with zero eligible
// evidence gets the neutral midpoint (50), never 0 — missing information
// must never read as "bad," only as "low confidence" via a separately
// tracked coverage of 0.
export function computeDimensionScores(
  productIds: string[],
  dimension: DimensionDefinition,
  observations: EvidenceObservation[],
  sources: Record<string, Source>,
  config: CategoryConfig,
  now: Date
): Record<string, DimensionScore> {
  const aggregates = new Map<string, RawAggregate>();
  for (const productId of productIds) {
    aggregates.set(productId, aggregateRaw(productId, dimension, observations, sources, config, now));
  }

  const rawValues = [...aggregates.values()].map((a) => a.raw).filter((v): v is number => v !== null);
  const normaliseFn = dimension.normalisation === "zscore-clamped" ? zScoreClampedTo100 : minMaxTo100;

  const result: Record<string, DimensionScore> = {};
  for (const productId of productIds) {
    const agg = aggregates.get(productId)!;
    const score = agg.raw === null ? 50 : rawValues.length > 0 ? normaliseFn(rawValues, agg.raw) : 50;
    const coverage = Math.min(1, agg.weightTotal / dimension.minEvidenceForFullConfidence);
    result[productId] = { dimensionId: dimension.id, score, coverage, observationIds: agg.observationIds };
  }
  return result;
}

// "Value for money" is deliberately never scored from its own evidence pool
// (brief: reflect performance relative to cost, not just the lowest price).
// Derived here from the product's OTHER dimension scores (simple equal-
// weighted average — not the user's live preference weights, so selecting
// "Best value" can't create a circular dependency on itself) divided by a
// verified representative price.
export function computeValueDimension(
  productIds: string[],
  otherScoresByProduct: Record<string, DimensionScore[]>,
  priceByProduct: Record<string, number>,
  valueDimension: DimensionDefinition
): Record<string, DimensionScore> {
  const rawByProduct = new Map<string, number>();
  for (const productId of productIds) {
    const dims = otherScoresByProduct[productId] ?? [];
    const price = priceByProduct[productId];
    if (dims.length === 0 || !price || price <= 0) continue;
    const performance = dims.reduce((sum, d) => sum + d.score, 0) / dims.length;
    rawByProduct.set(productId, performance / price);
  }

  const rawValues = [...rawByProduct.values()];
  const result: Record<string, DimensionScore> = {};
  for (const productId of productIds) {
    const raw = rawByProduct.get(productId);
    const dims = otherScoresByProduct[productId] ?? [];
    const score = raw === undefined ? 50 : rawValues.length > 0 ? minMaxTo100(rawValues, raw) : 50;
    // Value's confidence can't exceed the weakest signal it's built on.
    const coverage = dims.length > 0 ? Math.min(...dims.map((d) => d.coverage)) : 0;
    const observationIds = dims.flatMap((d) => d.observationIds);
    result[productId] = { dimensionId: valueDimension.id, score, coverage, observationIds };
  }
  return result;
}
