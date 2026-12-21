import { NextResponse } from "next/server";
import { engineRequest, errorResponse } from "@/lib/engine";
import { ENGINE_AUTH_PATHS } from "@/lib/auth/constants";
import { sessionResponse } from "@/lib/auth/cookies";
import type { AuthSession } from "@aquile/contracts/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const credentials =
    typeof body?.credential === "string"
      ? { credential: body.credential, nonce: body.nonce }
      : { email: body?.email, token: body?.token };
  if (!Object.values(credentials).every((value) => typeof value === "string" && value.trim())) {
    return NextResponse.json({ error: "Missing sign-in credentials." }, { status: 400 });
  }
  const result = await engineRequest<AuthSession>(ENGINE_AUTH_PATHS.sessions, {
    method: "POST",
    body: credentials,
  });
  if (!result.ok) return errorResponse(result);

  return sessionResponse(result.data);
}
