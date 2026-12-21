import type { NextRequest } from "next/server";
import { privateRead, reply } from "@/lib/engine/private-response";
import { ASSET_ID_PATTERN } from "@/lib/media/constants";
import { getAssetGeneration } from "@/components/media-viewer/query";

export function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return privateRead(request, async () => {
    const { id } = await context.params;
    if (!ASSET_ID_PATTERN.test(id)) return reply({ error: "Invalid asset ID." }, 400);
    return reply({ generation: await getAssetGeneration(id) });
  });
}
