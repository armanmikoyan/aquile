import { NextResponse } from "next/server";
import { REFRESH_COOKIE, REFRESH_MAX_AGE, SESSION_COOKIE } from "./constants";
import type { AuthSession } from "@aquile/contracts/auth";
import { sessionMaxAge } from "./utils";

/**
 * Secure cookies are dropped over plain HTTP, which signs the user out right
 * after a successful login. Follow the public site URL; fall back to production
 * defaults when it is not configured.
 */
function useSecureCookies(): boolean {
  const siteUrl = process.env.SITE_URL;

  if (siteUrl) return siteUrl.startsWith("https://");

  return process.env.NODE_ENV === "production";
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: useSecureCookies(),
    path: "/",
    maxAge,
  };
}

export function setSessionCookies(response: NextResponse, session: AuthSession): void {
  response.cookies.set(SESSION_COOKIE, session.accessToken, cookieOptions(sessionMaxAge(session.expiresAt)));
  response.cookies.set(REFRESH_COOKIE, session.refreshToken, cookieOptions(REFRESH_MAX_AGE));
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  response.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
}

/** The signed-in user for the browser, with the session stored in cookies. */
export function sessionResponse(session: AuthSession): NextResponse {
  const response = NextResponse.json({ user: session.user });
  setSessionCookies(response, session);

  return response;
}
