import { FEATURED_MODEL_SLUGS } from "@/lib/catalog/constants";
import type { GenerationMode, GenerationTask, ModelOption } from "@/lib/catalog/types";

export type AspectRatioOption = {
  value: string;
  label: string;
  width: string;
  height: string;
};

function parseAspectRatio(value: string) {
  const match = /^\s*(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)\s*$/.exec(value);
  if (!match) return null;

  const width = Number.parseFloat(match[1]!);
  const height = Number.parseFloat(match[2]!);

  return width > 0 && height > 0 ? { width, height } : null;
}

export function aspectRatioLabel(value: string) {
  const ratio = parseAspectRatio(value);
  if (!ratio) return value === "Original" ? "Original" : "Custom";

  if (ratio.width === ratio.height) return "Square";

  return ratio.width > ratio.height ? "Landscape" : "Portrait";
}

export function aspectRatioOption(value: string): AspectRatioOption {
  const ratio = parseAspectRatio(value);
  const label = aspectRatioLabel(value);

  if (!ratio) return { value, label, width: "0.75rem", height: "0.75rem" };

  const longest = "1rem";
  const shortest = `${(Math.min(ratio.width, ratio.height) / Math.max(ratio.width, ratio.height)).toFixed(3)}rem`;

  return ratio.width >= ratio.height
    ? { value, label, width: longest, height: shortest }
    : { value, label, width: shortest, height: longest };
}

export function aspectRatiosFor({ capabilities }: Pick<ModelOption, "capabilities">, resolution?: string) {
  const ratios = resolution ? capabilities.aspectRatiosByResolution?.[resolution] : undefined;
  return (ratios ?? capabilities.aspectRatios).map(aspectRatioOption);
}

export function durationsFor({ capabilities }: Pick<ModelOption, "capabilities">, task?: GenerationTask | null) {
  return (task && capabilities.durationsByTask?.[task]) ?? capabilities.durationsSeconds;
}

export function resolutionsFor(model: Pick<ModelOption, "capabilities">) {
  return model.capabilities.resolutions;
}

export function modelsForMode(models: readonly ModelOption[], mode: GenerationMode) {
  return models.filter((model) => model.capabilities.modes.includes(mode));
}

export type ModelGroup = {
  key: string;
  name: string;
  models: ModelOption[];
};

/** Vendors in first-seen order; models without a vendor collect under one group. */
export function groupModelsByVendor(models: readonly ModelOption[], otherLabel = "Other"): ModelGroup[] {
  const groups = new Map<string, ModelGroup>();

  for (const model of models) {
    const key = model.vendor?.id ?? "other";
    const name = model.vendor?.name ?? otherLabel;
    const group = groups.get(key);

    if (group) group.models.push(model);
    else groups.set(key, { key, name, models: [model] });
  }

  return [...groups.values()];
}

/** Curated picks first, then the most capable models: native audio and breadth of capabilities. */
export function featuredModels(models: readonly ModelOption[], limit = 3) {
  const curated = FEATURED_MODEL_SLUGS.flatMap((slug) => models.find((model) => model.slug === slug) ?? []);
  const curatedIds = new Set(curated.map((model) => model.id));
  const ranked = models
    .filter((model) => !curatedIds.has(model.id))
    .toSorted((a, b) => capabilityScore(b) - capabilityScore(a));

  return [...curated, ...ranked].slice(0, limit);
}

function capabilityScore(model: ModelOption) {
  const caps = model.capabilities;

  return (
    (caps.audio ? 4 : 0) +
    caps.resolutions.length * 2 +
    caps.durationsSeconds.length +
    caps.aspectRatios.length +
    (caps.tasks?.length ?? 0)
  );
}

/** Matches the model, vendor, summary and the capabilities a customer may search for. */
export function filterModels(models: readonly ModelOption[], query: string) {
  const needle = query.trim().toLowerCase();

  if (!needle) return [...models];

  return models.filter((model) =>
    [
      model.displayName,
      model.slug,
      model.summary,
      model.vendor?.name ?? "",
      ...model.capabilities.modes,
      ...model.capabilities.inputs,
      ...model.capabilities.resolutions,
      ...model.capabilities.tasks,
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}

/** Check the capabilities published by the model catalog. */
export function supportsModelTask(model: Pick<ModelOption, "capabilities">, task: GenerationTask) {
  return model.capabilities.tasks.includes(task);
}
