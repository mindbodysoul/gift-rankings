import type { EvidenceObservation, Source } from "../../data/ranking/types";

// Observations sharing a duplicationGroupId are the same underlying finding
// repeated across outlets (a syndicated lab result, a manufacturer claim
// quoted by several retailers). Collapsing each group to one representative
// before weighting is what stops re-reporting the same fact several times
// from inflating a score or confidence.
export function dedupeByGroup(observations: EvidenceObservation[], sources: Record<string, Source>): EvidenceObservation[] {
  const singles: EvidenceObservation[] = [];
  const groups = new Map<string, EvidenceObservation[]>();

  for (const obs of observations) {
    if (!obs.duplicationGroupId) {
      singles.push(obs);
      continue;
    }
    const list = groups.get(obs.duplicationGroupId) ?? [];
    list.push(obs);
    groups.set(obs.duplicationGroupId, list);
  }

  const representatives = [...singles];
  for (const group of groups.values()) {
    representatives.push(pickRepresentative(group, sources));
  }
  return representatives;
}

function pickRepresentative(group: EvidenceObservation[], sources: Record<string, Source>): EvidenceObservation {
  // Prefer the primary-research original over a derivative restatement of
  // it; break ties deterministically by earliest publication date (the
  // original, not a later syndication), then by evidence id.
  return [...group].sort((a, b) => {
    const aPrimary = sources[a.sourceId]?.isPrimaryResearch ? 1 : 0;
    const bPrimary = sources[b.sourceId]?.isPrimaryResearch ? 1 : 0;
    if (aPrimary !== bPrimary) return bPrimary - aPrimary;
    if (a.publishedDate !== b.publishedDate) return a.publishedDate.localeCompare(b.publishedDate);
    return a.id.localeCompare(b.id);
  })[0];
}
