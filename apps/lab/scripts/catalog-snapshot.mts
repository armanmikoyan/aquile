import { writeFile } from "node:fs/promises";
import type { OfferingsResponse } from "../src/lib/catalog/types";
import { ENGINE_PATHS } from "../src/lib/engine/constants";

const response = await fetch(new URL(ENGINE_PATHS.offerings, process.env.ENGINE_URL ?? "http://localhost:4000"));
if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
const { offerings }: OfferingsResponse = await response.json();
if (!offerings.length) throw new Error("Refusing to publish an empty catalog");

const models = offerings.map(({ model, price: { unit, unitPriceMicros, rules, example, currency } }) => ({
  model,
  price: { unit, unitPriceMicros, rules, example, currency },
}));
await writeFile(new URL("../src/lib/catalog/models.json", import.meta.url), JSON.stringify(models, null, 2) + "\n");
