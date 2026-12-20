import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookies } from "@/lib/auth/cookies";
import { ENGINE_AUTH_PATHS, SESSION_COOKIE } from "@/lib/auth/constants";
import type { SessionUser } from "@aquile/contracts/auth";
import { isRejectedToken } from "@/lib/auth/utils";
import { engineRequest, errorResponse } from "@/lib/engine";

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) return NextResponse.json({ user: null });

  const result = await engineRequest<{ user: SessionUser }>(ENGINE_AUTH_PATHS.session, { token });

  if (result.ok) return NextResponse.json({ user: result.data.user });
  if (!isRejectedToken(result.status)) return errorResponse(result);

  const response = NextResponse.json({ user: null });
  clearSessionCookies(response);

  return response;
}
