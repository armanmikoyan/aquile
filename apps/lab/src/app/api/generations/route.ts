import type { NextRequest } from "next/server";
import { privateRead, reply } from "@/lib/engine/private-response";
import { generationListPath, readGenerations } from "@/components/studio/query";
export function GET(request: NextRequest) {
  return privateRead(request, async (params) => {
    const path = generationListPath(params);
    if (!path) return reply({ ok: false, status: 400, message: "Invalid generation query." }, 400);
    const result = await readGenerations(path);
    return reply(result, result.ok ? 200 : result.status);
  });
}
