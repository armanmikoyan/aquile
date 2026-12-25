import { isDeepStrictEqual } from "node:util";
import { prices } from "@/shared/rate-card";
import { pinnedModels } from "../../manifest";
import { logger } from "@/infra/logger";
import { httpError } from "@/shared/utils";
import { RUNWARE_MODEL_INDEX_URL, RUNWARE_PROVIDER, RUNWARE_SCHEMA_BATCH_SIZE, RUNWARE_TIMEOUT_MS } from "./constants";
import type { RunwareIndexEntry, RunwareModelSchema, RunwareModelUpdate } from "./types";
import { toSyncUpdate } from "./utils";

async function requestJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(RUNWARE_TIMEOUT_MS) });
  if (!response.ok) throw httpError(502, `Runware request failed with ${response.status}.`);
  return response.json() as Promise<T>;
}

export const runwareAdapter = {
  provider: RUNWARE_PROVIDER,
  async fetchModelUpdates(targets: readonly { providerModelKey: string }[]): Promise<RunwareModelUpdate[]> {
    const entries = await requestJson<RunwareIndexEntry[]>(RUNWARE_MODEL_INDEX_URL);
    if (!Array.isArray(entries) || !entries.length || entries.some((entry) => !entry?.air || !entry.schema))
      throw httpError(502, "Invalid Runware model index.");

    const index = new Map(entries.map((entry) => [entry.air, entry.schema]));
    const updates: RunwareModelUpdate[] = [];
    for (let i = 0; i < targets.length; i += RUNWARE_SCHEMA_BATCH_SIZE) {
      const batch = targets.slice(i, i + RUNWARE_SCHEMA_BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async ({ providerModelKey }) => {
          const url = index.get(providerModelKey);
          if (!url) return toSyncUpdate(providerModelKey, null);
          try {
            const schema = await requestJson<RunwareModelSchema>(url);
            if (schema.info["x-air-id"] !== providerModelKey)
              throw httpError(502, "Unexpected Runware schema identity.");
            const update = toSyncUpdate(providerModelKey, schema);
            const pinned = pinnedModels.find((model) => model.providerModelKey === providerModelKey);
            if (pinned) {
              const pricing = schema.info["x-pricing"];
              const rates =
                pricing?.rates?.map(({ amount, unit, label }) =>
                  label === undefined ? { amount, unit } : { amount, unit, label },
                ) ?? [];
              const ratesChanged =
                pricing?.currency !== "USD" || !isDeepStrictEqual(rates, prices[pinned.slug].providerRates);
              const settingsChanged = !isDeepStrictEqual(update.capabilities, {
                ...pinned.capabilities,
                presets: pinned.presets,
              });
              if (ratesChanged || settingsChanged)
                logger.warn(
                  { providerModelKey, ratesChanged, settingsChanged },
                  "Runware changed. Review pinned catalog before updating rates or settings",
                );
            }
            return update;
          } catch (error) {
            logger.warn({ err: error, providerModelKey }, "Keeping previous Runware model after failed lookup");
            return null;
          }
        }),
      );
      for (const result of results) if (result) updates.push(result);
    }
    if (targets.length && !updates.some((update) => index.has(update.providerModelKey)))
      throw httpError(502, "No matching Runware schemas could be read.");
    return updates;
  },
};
