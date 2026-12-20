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
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";

  return value;
}
