import { FEATURED_MODEL_SLUGS } from "@/lib/catalog/constants";
import type { ModelOption } from "@/lib/catalog/types";
import type { GenerationKind, ModelRateRow, RateSort } from "./types";

/** Higher resolutions first, matching how providers list their rate sheets. */
function resolutionRank(resolution: string) {
  const match = /^([\d.]+)\s*([kp])$/i.exec(resolution);
  if (!match) return 0;

  return Number(match[1]) * (match[2].toLowerCase() === "k" ? 1000 : 1);
}

function resolutionMultiplier(model: ModelOption, resolution: string) {
  const target = resolution.toLowerCase();
  const key = Object.keys(model.resolutionMultipliers).find((item) => item.toLowerCase() === target);

  if (key) return model.resolutionMultipliers[key] ?? 1;

  const aliases: Record<string, string> = { "1440p": "2k", "2160p": "4k", "4320p": "8k" };
  const alias = aliases[target];
  const aliasKey = alias
    ? Object.keys(model.resolutionMultipliers).find((item) => item.toLowerCase() === alias)
    : undefined;

  return aliasKey ? (model.resolutionMultipliers[aliasKey] ?? 1) : 1;
}

function displayResolution(resolution: string) {
  return resolution.replace(/k$/i, "K");
}

/** Shows the best model from each vendor first, then the rest of each vendor's lineup. */
export function prioritizeModelsByVendor(models: readonly ModelOption[]) {
  const featuredRank = new Map<string, number>(FEATURED_MODEL_SLUGS.map((slug, index) => [slug, index]));
  const ranked = models
    .map((model, index) => ({ model, index, rank: featuredRank.get(model.slug) ?? Number.POSITIVE_INFINITY }))
    .toSorted((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ model }) => model);
  const byVendor = new Map<string, ModelOption[]>();

  for (const model of ranked) {
    const key = model.vendor?.id ?? "__other";
    const bucket = byVendor.get(key);

    if (bucket) bucket.push(model);
    else byVendor.set(key, [model]);
  }

  const top: ModelOption[] = [];
  const rest: ModelOption[] = [];

  for (const bucket of byVendor.values()) {
    const [best, ...remaining] = bucket;
    if (best) top.push(best);
    rest.push(...remaining);
  }

  return [...top, ...rest];
}

export function modelStudioHref(kind: GenerationKind, model: ModelOption, resolution: string | null) {
  const params = new URLSearchParams({ model: model.slug });
  if (resolution) params.set("resolution", resolution);

  return `/create/${kind}?${params.toString()}`;
}

/** Audio rates are per output or per second already; their capability list is formats, not resolutions. */
function rateRowsForModel(model: ModelOption, kind: ModelRateRow["kind"]): ModelRateRow[] {
  if (kind === "audio") {
    return [{ kind, model, resolution: null, rawResolution: null, unitPrice: model.unitPrice }];
  }

  const resolutions = [...new Set(model.capabilities.resolutions)]
    .toSorted((a, b) => resolutionRank(b) - resolutionRank(a))
    .slice(0, 3);

  if (resolutions.length === 0) {
    return [{ kind, model, resolution: null, rawResolution: null, unitPrice: model.unitPrice }];
  }

  return resolutions.map((resolution) => ({
    kind,
    model,
    resolution: displayResolution(resolution),
    rawResolution: resolution,
    unitPrice: Math.round(model.unitPrice * resolutionMultiplier(model, resolution) * 1_000_000) / 1_000_000,
  }));
}

/** Orders models before pagination; price sorts use the cheapest or priciest resolution as the model's anchor. */
export function orderModelsForRates(
  models: readonly ModelOption[],
  kind: ModelRateRow["kind"],
  sort: RateSort,
): ModelOption[] {
  if (sort === "featured") return prioritizeModelsByVendor(models);

  const indexed = models.map((model, index) => ({ model, index }));

  if (sort === "vendor") {
    return indexed
      .toSorted((a, b) => {
        const left = a.model.vendor?.name ?? "";
        const right = b.model.vendor?.name ?? "";

        return left.localeCompare(right, "en", { sensitivity: "base" }) || a.index - b.index;
      })
      .map(({ model }) => model);
  }

  const ascending = sort === "price-asc";
  const anchored = indexed.map(({ model, index }) => {
    const prices = rateRowsForModel(model, kind).map((row) => row.unitPrice);
    const price = ascending ? Math.min(...prices) : Math.max(...prices);

    return { model, index, price };
  });

  return anchored
    .toSorted((a, b) => (ascending ? a.price - b.price : b.price - a.price) || a.index - b.index)
    .map(({ model }) => model);
}

export function buildModelRateRows(
  models: readonly ModelOption[],
  kind: ModelRateRow["kind"],
  sort: RateSort = "featured",
): ModelRateRow[] {
  const rows = models.flatMap((model) => rateRowsForModel(model, kind));

  if (sort === "price-asc") return rows.toSorted((a, b) => a.unitPrice - b.unitPrice);
  if (sort === "price-desc") return rows.toSorted((a, b) => b.unitPrice - a.unitPrice);

  return rows;
}

export function isPaddleTransactionId(value: unknown): value is string {
  return typeof value === "string" && /^txn_[a-z0-9]{1,26}$/.test(value);
}

/** Whole example outputs the amount buys: clips of the example length for video, single images for image models. */
export function modelCapacity(model: ModelOption | undefined, amount: number) {
  const price = model?.example.total ?? 0;

  return price > 0 ? Math.floor(amount / price) : 0;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}
