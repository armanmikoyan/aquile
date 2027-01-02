/** A verified authentication subject, before it is resolved to a user. */
export interface AuthSubject {
  authSubject: string;
  email?: string;
  avatarUrl?: string;
}

/**
 * The authenticated caller attached to a request by `auth.requireAuth`. The
 * Supabase Auth subject is the application user id, so the resolved id is the
 * only identity a controller needs; the profile itself is read when wanted.
 */
export interface AuthContext {
  userId: string;
  authSubject: string;
}

export type { AuthSession, SessionUser, OAuthStart, OAuthProvider } from "@aquile/contracts/auth";

export interface OtpRequestBody {
  email?: unknown;
}

export type SessionCredentials = { email: string; token: string } | { credential: string; nonce: string };

export type RefreshBody = Partial<Record<keyof import("@aquile/contracts/auth").RefreshSessionRequest, unknown>>;

export interface OAuthBody {
  redirectTo?: unknown;
}

export interface CallbackBody {
  code?: unknown;
  codeVerifier?: unknown;
  flowId?: unknown;
}
