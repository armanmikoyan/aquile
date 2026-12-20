import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookies } from "@/lib/auth/cookies";
import { ENGINE_AUTH_PATHS, SESSION_COOKIE } from "@/lib/auth/constants";
import { clearOAuthCookie } from "@/lib/auth/oauth/cookies";
import { engineRequest } from "@/lib/engine";

export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (token) {
    await engineRequest(ENGINE_AUTH_PATHS.signOut, { method: "POST", token });
  }

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookies(response);
  clearOAuthCookie(response);

  return response;
}
