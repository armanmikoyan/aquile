import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookies, setSessionCookies } from "@/lib/auth/cookies";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth/constants";
import { OAUTH_COOKIE } from "@/lib/auth/oauth/constants";
import { isOAuthCookie } from "@/lib/auth/oauth/cookies";
import { publicOrigin } from "@/lib/auth/origin";
import type { AuthSession } from "@aquile/contracts/auth";
import { loginHref } from "@/lib/auth/utils";
import { renewSession } from "@/lib/auth/refresh";

const studios = new Set(["video", "image", "audio"]);

/**
 * Swap an expired access cookie for a fresh session before anything renders,
 * writing it onto the request so pages, actions and routes see it this time.
 */
async function refreshSession(request: NextRequest): Promise<AuthSession | "rejected" | null> {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (request.cookies.has(SESSION_COOKIE) || !refreshToken) return null;

  const session = await renewSession(refreshToken);
  if (session === "rejected") request.cookies.delete(REFRESH_COOKIE);
  else if (session) {
    request.cookies.set(SESSION_COOKIE, session.accessToken);
    request.cookies.set(REFRESH_COOKIE, session.refreshToken);
  }
  return session;
}

function route(request: NextRequest): NextResponse {
  const { pathname, search, searchParams } = request.nextUrl;
  const next = () => NextResponse.next({ request: { headers: request.headers } });

  if (pathname === "/" && searchParams.has("code")) {
    const pending = request.cookies.getAll().filter(isOAuthCookie);
    if (!pending.length) return next();

    const callback = new URL("/api/auth/callback", publicOrigin(request));
    callback.search = search;
    // The provider's site-URL fallback may strip the attempt. Never guess
    // between multiple verifiers.
    if (!searchParams.has("attempt") && pending.length === 1 && pending[0].name !== OAUTH_COOKIE) {
      callback.searchParams.set("attempt", pending[0].name.slice(OAUTH_COOKIE.length + 1));
    }

    return NextResponse.redirect(callback);
  }

  if (pathname.startsWith("/settings")) {
    if (request.cookies.has(SESSION_COOKIE) || request.cookies.has(REFRESH_COOKIE)) return next();

    return NextResponse.redirect(new URL(loginHref(pathname, search), publicOrigin(request)));
  }

  const [section, mode, ...rest] = pathname.split("/").filter(Boolean);

  if (section !== "create" || rest.length > 0) return next();
  if (mode && studios.has(mode)) return next();

  return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
}

export async function proxy(request: NextRequest) {
  // Auth routes own their cookies, including refresh during a session check.
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/auth/")) return route(request);

  const session = await refreshSession(request);
  const response = route(request);

  if (session === "rejected") clearSessionCookies(response);
  else if (session) setSessionCookies(response, session);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
