import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";
import { clearSessionCookies } from "@/lib/auth/cookies";
import { ENGINE_AUTH_PATHS, SESSION_COOKIE } from "@/lib/auth/constants";
import { clearOAuthCookie, isOAuthCookie } from "@/lib/auth/oauth/cookies";
import { engineRequest } from "@/lib/engine";

import { readSession } from "@/lib/auth/session";

export async function GET() {
  const session = await readSession();
  const headers = { "Cache-Control": "private, no-store" };

  if (session === "unavailable") {
    return NextResponse.json({ error: "Could not check your session." }, { status: 503, headers });
  }

  const response = NextResponse.json({ user: session === "rejected" ? null : session }, { headers });
  if (session === "rejected") clearSessionCookies(response);

  return response;
}

export async function DELETE() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  // Remote revocation is best effort; a stalled engine must not prevent
  // clearing this browser's session.
  if (token) {
    after(async () => {
      await engineRequest(ENGINE_AUTH_PATHS.signOut, { method: "DELETE", token });
    });
  }

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookies(response);
  for (const { name } of store.getAll().filter(isOAuthCookie)) clearOAuthCookie(response, name);

  return response;
}
