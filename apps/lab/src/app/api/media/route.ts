import type { NextRequest } from "next/server";
import { privateRead, reply } from "@/lib/engine/private-response";
import { loadMediaPage } from "@/lib/media/actions";
export function GET(request: NextRequest) {
  return privateRead(request, async (params) => {
    const result = await loadMediaPage({ cursor: params.get("cursor"), favorite: false });
    return reply(result, result.ok ? 200 : result.status);
  });
}
