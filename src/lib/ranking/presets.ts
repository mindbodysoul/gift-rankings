import type { CategoryConfig, WeightVector } from "../../data/ranking/types";

export function resolvePreset(presetId: string, config: CategoryConfig): WeightVector {
  const preset = config.presets.find((p) => p.id === presetId);
  return preset ? preset.weights : config.defaultWeights;
}
