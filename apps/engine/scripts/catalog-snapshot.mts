import { writeFile, readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { pinnedModels } from "../src/modules/catalog/manifest";
import { toPublicModel } from "../src/modules/catalog/utils";
import { listActivePrices } from "../src/modules/pricing/repository";
import { buildRates } from "../src/modules/pricing/utils";
import { buildOfferings } from "../src/modules/offerings/utils";

const models = pinnedModels.map(toPublicModel);
const rates = buildRates(models, listActivePrices(models));
const offerings = buildOfferings(models, rates).map(
  ({ model, price: { unit, unitPriceMicros, rules, example, currency } }) => ({
    model,
    price: { unit, unitPriceMicros, rules, example, currency },
  }),
);
if (!models.length || offerings.length !== models.length) throw new Error("Incomplete public catalog");
const output = new URL("../../lab/src/lib/catalog/models.json", import.meta.url);
if (process.argv.includes("--check")) {
  if (!isDeepStrictEqual(offerings, JSON.parse(await readFile(output, "utf8"))))
    throw new Error("Stale Lab catalog. Run npm run catalog:snapshot");
} else await writeFile(output, JSON.stringify(offerings, null, 2) + "\n");
console.log("Verified", offerings.length, "public offerings");
