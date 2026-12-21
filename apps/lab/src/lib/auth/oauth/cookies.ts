import type { NextRequest, NextResponse } from "next/server";
import { cookieOptions } from "@/lib/auth/cookies";
import { safeNext } from "@/lib/auth/utils";
import { OAUTH_COOKIE, OAUTH_MAX_AGE } from "./constants";
import type { OAuthCookie } from "./types";

function parseOAuthCookie(value: string | undefined): OAuthCookie | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);

    if (typeof parsed !== "object" || parsed === null) return null;

    const { codeVerifier, flowId, next } = parsed as Record<string, unknown>;

    if (typeof codeVerifier !== "string" || !codeVerifier) return null;

    return {
      codeVerifier,
      flowId: typeof flowId === "string" ? flowId : null,
      next: safeNext(next),
    };
  } catch {
    return null;
  }
}

export function isOAuthCookie({ name }: { name: string }): boolean {
  return name === OAUTH_COOKIE || name.startsWith(`${OAUTH_COOKIE}.`);
}

export function readOAuthCookie(request: NextRequest) {
  const attempt = request.nextUrl.searchParams.get("attempt");
  const name = attempt === null ? OAUTH_COOKIE : `${OAUTH_COOKIE}.${attempt}`;
  const oauth = parseOAuthCookie(request.cookies.get(name)?.value);
  return oauth ? { ...oauth, name } : null;
}

export function setOAuthCookie(response: NextResponse, attempt: string, oauth: OAuthCookie): void {
  response.cookies.set(`${OAUTH_COOKIE}.${attempt}`, JSON.stringify(oauth), cookieOptions(OAUTH_MAX_AGE));
}

export function clearOAuthCookie(response: NextResponse, name: string): void {
  response.cookies.set(name, "", cookieOptions(0));
}
