import type { EvidenceObservation, Source } from "../ranking/types";
import sourcesData from "../../content/evidence/air-fryers/sources.json";
import observationsData from "../../content/evidence/air-fryers/observations.json";

export const airFryerSources: Record<string, Source> = Object.fromEntries(
  (sourcesData.sources as Source[]).map((s) => [s.id, s])
);

export const airFryerObservations: EvidenceObservation[] = observationsData.observations as EvidenceObservation[];
