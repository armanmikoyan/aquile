import "server-only";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { AssetGeneration } from "./types";

/** The generation that produced one of the signed-in user's assets, when there is one. */
export async function getAssetGeneration(assetId: string): Promise<AssetGeneration | null> {
  const result = await engineSend<{ generation: AssetGeneration }>(
    `${ENGINE_PATHS.generations}/by-asset/${encodeURIComponent(assetId)}`,
    {},
  );

  return result.ok ? result.data.generation : null;
}
