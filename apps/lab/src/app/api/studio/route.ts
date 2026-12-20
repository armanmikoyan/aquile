import { getAssetGeneration } from "@/components/media-viewer/query";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { generationListPath, readGenerations } from "@/components/studio/query";
import { ASSET_ID_PATTERN } from "@/lib/media/constants";
import { loadMediaPage } from "@/lib/media/actions";

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: NextRequest) {
  if (!request.cookies.get(SESSION_COOKIE)?.value)
    return reply({ ok: false, status: 401, message: "Sign in required." }, 401);

  const params = request.nextUrl.searchParams;
  const cursor = params.get("cursor");
  const resource = params.get("resource");

  if (resource === "media" || resource === "favorites") {
    const result = await loadMediaPage({ cursor, favorite: resource === "favorites" });
    return reply(result, result.ok ? 200 : result.status);
  }

  const assetId = params.get("assetId");
  if (resource === "generation" && assetId && ASSET_ID_PATTERN.test(assetId)) {
    return reply({ generation: await getAssetGeneration(assetId) });
  }

  const path = generationListPath(params);
  if (!path) return reply({ ok: false, status: 400, message: "Invalid Studio query." }, 400);

  const result = await readGenerations(path);
  return reply(result, result.ok ? 200 : result.status);
}
