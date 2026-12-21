import type { OAuthProvider } from "@aquile/contracts/auth";

export const AUTH_COOKIE_PREFIX = "auth";

export const SESSION_COOKIE = `${AUTH_COOKIE_PREFIX}.session`;
export const REFRESH_COOKIE = `${AUTH_COOKIE_PREFIX}.refresh`;

export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

/** The access cookie expires this long before its token, so the proxy refreshes before the engine rejects it. */
export const SESSION_EXPIRY_MARGIN_SECONDS = 60;

const ENGINE_AUTH = "/api/v1/auth";

/** Engine endpoints behind the auth routes. */
export const ENGINE_AUTH_PATHS = {
  otp: `${ENGINE_AUTH}/challenges`,
  sessions: `${ENGINE_AUTH}/sessions`,
  callback: `${ENGINE_AUTH}/callback`,
  session: `${ENGINE_AUTH}/session`,
  refresh: `${ENGINE_AUTH}/session/refreshes`,
  signOut: `${ENGINE_AUTH}/session`,
  oauth: {
    google: `${ENGINE_AUTH}/oauth/google`,
    github: `${ENGINE_AUTH}/oauth/github`,
  } satisfies Record<OAuthProvider, string>,
};
