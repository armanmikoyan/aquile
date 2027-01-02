import { billableSeconds } from "@aquile/contracts/workflows";
import type { CatalogModel, GenerationMode, GenerationSettingsInput } from "@/modules/catalog";
import type { ParseResult } from "@/shared/types";
import { badRequest, isNonEmptyText, isOneOf, parseBoolean, parseFailure, parseInteger } from "@/shared/utils";
import { CURRENCY, EXAMPLE_VIDEO_SECONDS, PRICE_UNITS, QUOTE_KINDS } from "./constants";
import type {
  ModelPrice,
  PriceTotals,
  PriceUnit,
  PricingRate,
  PricingRules,
  Quote,
  QuoteRequest,
  RateExample,
} from "./types";

export function isPricedMode(value: unknown): value is GenerationMode {
  return typeof value === "string" && Object.hasOwn(PRICE_UNITS, value);
}

/** The unit price after volume tiers: the highest tier the quantity reaches, else the base price. */
export function tierUnitPrice(price: ModelPrice, quantity: number): number {
  let unitPriceMicros = price.unitPriceMicros;

  for (const tier of price.rules.tiers) {
    if (quantity >= tier.minQuantity) unitPriceMicros = tier.unitPriceMicros;
  }

  return unitPriceMicros;
}

export function settingsMultiplier(rules: PricingRules, settings: GenerationSettingsInput): number {
  const resolution = rules.resolutionMultipliers[settings.resolution] ?? 1;
  const audio = settings.audio ? rules.audioMultiplier : 1;

  return resolution * audio;
}

export function priceTotals(
  unitPriceMicros: number,
  multiplier: number,
  units: number,
  quantity: number,
  discountPercent: number,
): PriceTotals {
  const subtotalMicros = Math.round(unitPriceMicros * multiplier * units * quantity);
  const discountMicros = Math.round((subtotalMicros * discountPercent) / 100);

  return { subtotalMicros, discountMicros, totalMicros: subtotalMicros - discountMicros };
}

export function rateExample(unit: PriceUnit, price: ModelPrice): RateExample {
  const units = unit === PRICE_UNITS.video ? EXAMPLE_VIDEO_SECONDS : 1;

  return {
    units,
    totalMicros: priceTotals(price.unitPriceMicros, 1, units, 1, price.rules.discountPercent).totalMicros,
  };
}

export function sellingUnit(mode: GenerationMode, model: CatalogModel): PriceUnit {
  return mode === "audio" && !model.capabilities.durationsSeconds.length ? "per_render" : PRICE_UNITS[mode];
}

export function buildRates(models: readonly CatalogModel[], prices: readonly ModelPrice[]): PricingRate[] {
  const byModel = new Map(prices.map((price) => [price.modelId, price]));

  return models.flatMap((model) => {
    const price = byModel.get(model.id);
    const mode = model.capabilities.modes[0];

    if (!price || !mode) return [];

    const unit = price.unit ?? sellingUnit(mode, model);

    return [
      {
        modelId: model.id,
        unit,
        unitPriceMicros: price.unitPriceMicros,
        rules: price.rules,
        example: rateExample(unit, price),
        currency: CURRENCY,
        updatedAt: price.updatedAt,
      },
    ];
  });
}

export function buildQuote(request: QuoteRequest, model: CatalogModel, price: ModelPrice, quotedAt: Date): Quote {
  const { settings, quantity } = request;
  const unit = price.unit ?? sellingUnit(settings.mode, model);
  let units = unit === PRICE_UNITS.video ? billableSeconds(model.slug, settings.durationSeconds ?? 0) : 1;
  if (unit === "per_character" || unit === "per_byte") {
    const text = request.prompt;
    units =
      text == null
        ? (request.textUnits ?? 0)
        : unit === "per_character"
          ? Array.from(text).length
          : Buffer.byteLength(text, "utf8");
    if (!Number.isSafeInteger(units) || units < 1 || units > 1_000_000)
      throw badRequest("Speech requires a positive textUnits count in the model's billing unit.");
  }
  const unitPriceMicros = tierUnitPrice(price, quantity);
  const { subtotalMicros, discountMicros } = priceTotals(
    unitPriceMicros,
    settingsMultiplier(price.rules, settings),
    units,
    quantity,
    price.rules.discountPercent,
  );

  return {
    kind: request.kind,
    modelId: model.id,
    modelSlug: model.slug,
    settings,
    unit,
    units,
    quantity,
    unitPriceMicros,
    subtotalMicros,
    discountMicros,
    totalMicros: subtotalMicros - discountMicros,
    currency: CURRENCY,
    priceUpdatedAt: price.updatedAt,
    modelUpdatedAt: model.updatedAt,
    quotedAt: quotedAt.toISOString(),
  };
}

/** Read the quote query string into a typed request; model support and limits are the service's to judge. */
export function parseQuoteQuery(query: Record<string, unknown>): ParseResult<QuoteRequest> {
  const { kind, modelId, mode, resolution, aspectRatio, durationSeconds, audio, quantity, task } = query;

  if (!isOneOf(QUOTE_KINDS, kind)) {
    return parseFailure(`Kind must be one of: ${QUOTE_KINDS.join(", ")}.`);
  }

  if (!isNonEmptyText(modelId)) {
    return parseFailure("A model id is required.");
  }

  if (!isPricedMode(mode)) {
    return parseFailure(`Mode must be one of: ${Object.keys(PRICE_UNITS).join(", ")}.`);
  }

  if (task !== undefined && !isNonEmptyText(task)) return parseFailure("A valid task is required.");

  if (!isNonEmptyText(resolution)) {
    return parseFailure("A resolution is required.");
  }

  if (!isNonEmptyText(aspectRatio)) {
    return parseFailure("An aspect ratio is required.");
  }

  const seconds = durationSeconds === undefined ? undefined : parseInteger(durationSeconds);

  if (seconds === null) {
    return parseFailure("Duration must be a whole number of seconds.");
  }

  const withAudio = audio === undefined ? undefined : parseBoolean(audio);

  if (withAudio === null) {
    return parseFailure("Audio must be true or false.");
  }

  const textUnits = query.textUnits === undefined ? undefined : parseInteger(query.textUnits);
  if (textUnits === null) return parseFailure("Invalid textUnits.");
  const count = quantity === undefined ? 1 : parseInteger(quantity);

  if (count === null) {
    return parseFailure("Quantity must be a whole number.");
  }

  return {
    ok: true,
    value: {
      kind,
      ...(textUnits === undefined ? {} : { textUnits }),
      modelId: modelId.trim(),
      settings: { mode, resolution, aspectRatio, durationSeconds: seconds, audio: withAudio, task },
      quantity: count,
    },
  };
}
