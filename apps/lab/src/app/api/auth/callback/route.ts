import { NextResponse, type NextRequest } from "next/server";
import { publicOrigin } from "@/lib/auth/origin";
import { engineRequest } from "@/lib/engine";
import { ENGINE_AUTH_PATHS } from "@/lib/auth/constants";
import { clearOAuthCookie, readOAuthCookie } from "@/lib/auth/oauth/cookies";
import { setSessionCookies } from "@/lib/auth/cookies";
import type { AuthSession } from "@aquile/contracts/auth";

export async function GET(request: NextRequest) {
  const oauth = readOAuthCookie(request);
  const code = request.nextUrl.searchParams.get("code");
  const error = request.nextUrl.searchParams.get("error");

  function redirectToLogin() {
    const login = new URL("/login", publicOrigin(request));
    login.searchParams.set("error", "callback");
    if (oauth) login.searchParams.set("next", oauth.next);

    const response = NextResponse.redirect(login);
    if (oauth) clearOAuthCookie(response, oauth.name);
    return response;
  }

  if (error || !oauth || !code) return redirectToLogin();

  const result = await engineRequest<AuthSession>(ENGINE_AUTH_PATHS.callback, {
    method: "POST",
    body: {
      code,
      codeVerifier: oauth.codeVerifier,
      flowId: oauth.flowId,
    },
  });

  if (!result.ok) return redirectToLogin();

  const response = NextResponse.redirect(new URL(oauth.next, publicOrigin(request)));
  setSessionCookies(response, result.data);
  clearOAuthCookie(response, oauth.name);

  return response;
}
