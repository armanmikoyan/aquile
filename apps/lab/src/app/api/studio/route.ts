import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/app/api/auth/constants";
import { GENERATION_MODES } from "@/components/studio/constants";
import { historyPath, readGenerations } from "@/components/studio/query";
import { ENGINE_PATHS } from "@/lib/engine/constants";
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
  const mode = GENERATION_MODES.find((value) => value === params.get("mode"));
  const ids = params.get("ids");
  const path =
    resource === "history" && mode
      ? historyPath(mode, cursor)
      : resource === "status" && ids && ids.length <= 739
        ? `${ENGINE_PATHS.generations}?${new URLSearchParams({ ids })}`
        : null;
  if (!path) return reply({ ok: false, status: 400, message: "Invalid Studio query." }, 400);
  const result = await readGenerations(path);
  return reply(result, result.ok ? 200 : result.status);
}
