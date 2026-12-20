import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { EngineAsset } from "@/components/media-card/types";
import { SESSION_COOKIE } from "@/app/api/auth/constants";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineRequest, errorResponse } from "@/lib/engine";

type MediaRouteContext = { params: Promise<{ id: string }> };

/** Resolve a stable asset URL to a fresh signed storage URL for the signed-in viewer. */
export async function GET(request: Request, context: MediaRouteContext) {
  const { id } = await context.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return NextResponse.json({ error: "Sign in to view this asset." }, { status: 401 });
  }

  const download = new URL(request.url).searchParams.has("download");
  const path = `${ENGINE_PATHS.media}/${encodeURIComponent(id)}${download ? "/download" : ""}`;
  const result = await engineRequest<{ asset: EngineAsset }>(path, { token });

  if (!result.ok) return errorResponse(result);

  if (!result.data.asset.url) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  return NextResponse.redirect(result.data.asset.url, 307);
}
