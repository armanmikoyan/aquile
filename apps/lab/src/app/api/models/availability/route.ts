import { engineRequest } from "@/lib/engine";
import { ENGINE_PATHS } from "@/lib/engine/constants";

export async function GET() {
  const result = await engineRequest<{ slugs: string[] }>(ENGINE_PATHS.availability);
  const headers = { "Cache-Control": "no-store" };
  if (!result.ok || !Array.isArray(result.data?.slugs))
    return Response.json({ error: "Availability unavailable" }, { status: 503, headers });
  return Response.json({ slugs: result.data.slugs }, { headers });
}
