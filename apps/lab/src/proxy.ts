import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookies, setSessionCookies } from "@/app/api/auth/cookies";
import { ENGINE_AUTH_PATHS, REFRESH_COOKIE, SESSION_COOKIE } from "@/app/api/auth/constants";
import { OAUTH_COOKIE } from "@/app/api/auth/oauth/constants";
import { publicOrigin } from "@/app/api/auth/origin";
import type { AuthSession } from "@/app/api/auth/types";
import { isRejectedToken } from "@/app/api/auth/utils";
import { engineRequest } from "@/lib/engine";

const studios = new Set(["video", "image", "audio"]);

/**
 * Swap an expired access cookie for a fresh session before anything renders,
 * writing it onto the request so pages, actions and routes see it this time.
 */
async function refreshSession(request: NextRequest): Promise<AuthSession | "rejected" | null> {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (request.cookies.has(SESSION_COOKIE) || !refreshToken) return null;

  const result = await engineRequest<AuthSession>(ENGINE_AUTH_PATHS.refresh, {
    method: "POST",
    body: { refreshToken },
  });

  if (!result.ok) {
    if (!isRejectedToken(result.status)) return null;

    request.cookies.delete(REFRESH_COOKIE);
    return "rejected";
  }

  request.cookies.set(SESSION_COOKIE, result.data.accessToken);
  request.cookies.set(REFRESH_COOKIE, result.data.refreshToken);
  return result.data;
}

function route(request: NextRequest): NextResponse {
  const { pathname, search, searchParams } = request.nextUrl;
  const next = () => NextResponse.next({ request: { headers: request.headers } });

  if (pathname === "/" && request.cookies.has(OAUTH_COOKIE) && searchParams.has("code")) {
    const callback = new URL("/api/auth/callback", publicOrigin(request));
    callback.search = search;

    return NextResponse.redirect(callback);
  }

  if (pathname.startsWith("/settings")) {
    if (request.cookies.has(SESSION_COOKIE) || request.cookies.has(REFRESH_COOKIE)) return next();

    const login = new URL("/login", publicOrigin(request));
    login.searchParams.set("next", `${pathname}${search}`);

    return NextResponse.redirect(login);
  }

  const [section, mode, ...rest] = pathname.split("/").filter(Boolean);

  if (section !== "create" || rest.length > 0) return next();
  if (mode && studios.has(mode)) return next();

  return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
}

export async function proxy(request: NextRequest) {
  const session = await refreshSession(request);
  const response = route(request);

  if (session === "rejected") clearSessionCookies(response);
  else if (session) setSessionCookies(response, session);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
