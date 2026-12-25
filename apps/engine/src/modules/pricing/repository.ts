import type { CatalogModel } from "@/modules/catalog";
import { prices, priceVersion, sellingPrice } from "@/shared/rate-card";
import type { ModelPrice } from "./types";
import { sellingUnit } from "./utils";

export function findActivePrice(model: CatalogModel): ModelPrice | null {
  const card = prices[model.slug];
  const mode = model.capabilities.modes[0];
  if (!card || !mode || !model.active) return null;
  const unit =
    model.capabilities.tasks.includes("text_to_speech") && (card.unit === "per_character" || card.unit === "per_byte")
      ? card.unit
      : sellingUnit(mode, model);
  const unitPriceMicros = sellingPrice(card, mode, unit);
  return {
    unit,
    id: model.slug,
    modelId: model.id,
    unitPriceMicros,
    rules: card.rules,
    active: true,
    updatedAt: priceVersion,
  };
}
export function listActivePrices(models: readonly CatalogModel[]) {
  return models.map(findActivePrice).filter((p) => p !== null);
}
