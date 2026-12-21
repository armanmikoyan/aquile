import { SESSION_EXPIRY_MARGIN_SECONDS } from "./constants";

export function sessionMaxAge(expiresAt: number, now = Date.now()): number {
  return Math.max(0, expiresAt - Math.floor(now / 1000) - SESSION_EXPIRY_MARGIN_SECONDS);
}

/** The engine rejects an invalid access or refresh token with 400 or 401. */
export function isRejectedToken(status: number): boolean {
  return status === 400 || status === 401;
}

/** A same-origin path to return to after sign-in, or the home page. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\t\n\r]/.test(value)) return "/";

  // Check the normalized path too: dot segments can reveal a leading "//".
  const url = new URL(value, "https://lab.invalid");
  if (url.pathname.startsWith("//")) return "/";
  if (/^\/login\/?$/.test(url.pathname)) return "/";

  return `${url.pathname}${url.search}${url.hash}`;
}

/** Carry page filters and Studio selections, never callback credentials. */
export function loginHref(pathname: string, search: string): string {
  const params = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) {
    if (/^(code|state|attempt|sb_flow_id|access_token|refresh_token|token|id_token|_rsc)$/i.test(key)) continue;
    params.append(key, value);
  }
  const target = safeNext(params.size ? `${pathname}?${params}` : pathname);

  return target === "/" ? "/login" : `/login?next=${encodeURIComponent(target)}`;
}
