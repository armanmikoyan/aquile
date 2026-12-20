import type { NextRequest } from "next/server";

/** The public site origin, so redirects never leak an internal bind address like 0.0.0.0. */
export function publicOrigin(request: Pick<NextRequest, "nextUrl">): string {
  const configured = process.env.SITE_URL?.trim();

  if (configured) return configured.replace(/\/+$/, "");

  return request.nextUrl.origin;
}
