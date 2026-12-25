import data from "./models.json" with { type: "json" };
import { prices } from "@/shared/rate-card";
import { toModelCapabilities } from "./utils";
import type { CatalogModelWithCost } from "./types";
import { RUNWARE_COST_UNITS } from "./providers/runware/constants";
import { isUuid } from "@/shared/utils";

const unique = new Set<string>();
export const pinnedModels = data.models.map((entry): CatalogModelWithCost => {
  const { slug, id, providerModelKey, presets } = entry;
  const capabilities = toModelCapabilities(entry.capabilities);
  const card = prices[slug];
  if (
    !card ||
    !isUuid(id) ||
    !slug ||
    !providerModelKey ||
    !entry.name ||
    !Number.isFinite(Date.parse(data.updatedAt)) ||
    capabilities.modes.length !== 1 ||
    !capabilities.tasks.length ||
    capabilities.tasks.length !== entry.capabilities.tasks.length ||
    capabilities.inputSlots.length !== entry.capabilities.inputSlots.length ||
    (capabilities.modes[0] !== "audio" && !presets.length) ||
    !presets.every(
      (p) =>
        Number.isInteger(p.width) &&
        Number.isInteger(p.height) &&
        p.width > 0 &&
        p.height > 0 &&
        capabilities.resolutions.includes(p.resolution) &&
        capabilities.aspectRatios.includes(p.aspectRatio),
    )
  )
    throw new Error("Invalid model: " + slug);
  for (const key of [id, slug, providerModelKey]) {
    if (unique.has(key)) throw new Error("Duplicate model key: " + key);
    unique.add(key);
  }
  // Preserve the engine's legacy conservative cost summary. Full supplier units stay private.
  const rates = card.providerRates.filter((r) => RUNWARE_COST_UNITS[r.unit]);
  const unit = RUNWARE_COST_UNITS[rates[0]?.unit ?? ""];
  const comparable = unit && rates.every((r) => RUNWARE_COST_UNITS[r.unit] === unit);
  return {
    ...entry,
    capabilities,
    provider: "runware",
    active: true,
    updatedAt: data.updatedAt,
    providerCostMicros: comparable ? Math.round(Math.max(...rates.map((r) => r.amount)) * 1_000_000) : 0,
    providerCostUnit: unit === "per_second" ? "per_second" : "per_image",
  };
});
if (!pinnedModels.length || Object.keys(prices).length !== pinnedModels.length)
  throw new Error("Catalog and price list disagree");
export const bySlug = new Map(pinnedModels.map((m) => [m.slug, m]));
export const byId = new Map(pinnedModels.map((m) => [m.id, m]));
export const byProviderKey = new Map(pinnedModels.map((m) => [m.providerModelKey, m]));
