import { NextResponse } from "next/server";
import { engineRequest, errorResponse } from "@/lib/engine";
import { ENGINE_AUTH_PATHS } from "@/lib/auth/constants";
import { sessionResponse } from "@/lib/auth/cookies";
import type { AuthSession } from "@aquile/contracts/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { credential?: unknown; nonce?: unknown } | null;
  const credential = typeof body?.credential === "string" ? body.credential : "";
  const nonce = typeof body?.nonce === "string" ? body.nonce : "";

  if (!credential || !nonce) {
    return NextResponse.json({ error: "A Google credential and nonce are required." }, { status: 400 });
  }

  const result = await engineRequest<AuthSession>(ENGINE_AUTH_PATHS.googleToken, {
    method: "POST",
    body: { credential, nonce },
  });

  if (!result.ok) return errorResponse(result);

  return sessionResponse(result.data);
}
