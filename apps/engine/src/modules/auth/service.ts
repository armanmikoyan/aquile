import { logger } from "@/infra/logger";
import * as supabase from "@/infra/supabase";
import { users } from "@/modules/users";
import { isForeignKeyViolation, unauthorized } from "@/shared/utils";
import type { AuthSession, AuthSubject, OAuthProvider, OAuthStart, SessionCredentials, SessionUser } from "./types";
import { toAuthSubject, toSessionUser } from "./utils";

// Parallel requests share only the pending profile query. Each token is verified separately.
const pendingProfiles = new Map<string, ReturnType<typeof users.getById>>();

function readProfile(id: string) {
  const pending = pendingProfiles.get(id);
  if (pending) return pending;
  const profile = users.getById(id).finally(() => pendingProfiles.delete(id));
  pendingProfiles.set(id, profile);
  return profile;
}

/** Validate a bearer token and return the subject it belongs to. */
export async function verify(token: string): Promise<AuthSubject | null> {
  const user = await supabase.verifyAccessToken(token);

  return user ? toAuthSubject(user) : null;
}

/**
 * Make sure the identity that owns this token has a profile row, and keep it in
 * step with the provider while we are there. The row is the application's copy
 * of identity: `email` mirrors Supabase, written only when it actually changed
 * so authenticated reads stay write-free; `avatarUrl` is a first-wins snapshot,
 * so switching providers never swaps the picture.
 *
 * Callers get the stored profile back rather than the claims, so a request
 * never works from a copy of the row that may already be stale.
 */
export async function ensureUser(subject: AuthSubject): Promise<SessionUser> {
  const existing = await readProfile(subject.authSubject);

  if (!existing) {
    try {
      const created = await users.provision({
        id: subject.authSubject,
        email: subject.email,
        avatarUrl: subject.avatarUrl,
      });

      return toSessionUser(created.id, created.email ?? undefined, created.avatarUrl);
    } catch (error) {
      // Profiles cascade with the Supabase user. An asymmetric access token
      // still verifies locally after the account is deleted, so the failed
      // insert is how we learn the identity no longer exists.
      if (isForeignKeyViolation(error)) throw unauthorized();

      throw error;
    }
  }

  if (subject.email && existing.email !== subject.email) await users.syncEmail(existing.id, subject.email);

  if (subject.avatarUrl && !existing.avatarUrl) await users.syncAvatar(existing.id, subject.avatarUrl);

  return toSessionUser(
    existing.id,
    subject.email ?? existing.email ?? undefined,
    existing.avatarUrl ?? subject.avatarUrl,
  );
}

export async function sendOtpCode(email: string): Promise<void> {
  await supabase.sendOtpCode(email);
}

export async function createSession(credentials: SessionCredentials): Promise<AuthSession> {
  const session =
    "credential" in credentials
      ? await supabase.signInWithGoogleIdToken(credentials.credential, credentials.nonce)
      : await supabase.verifyOtpCode(credentials.email, credentials.token);
  const user = await ensureUser(toAuthSubject(session.user));
  return { ...session, user };
}

export async function getSessionUser(accessToken: string): Promise<SessionUser | null> {
  const user = await supabase.verifyAccessToken(accessToken);

  return user ? ensureUser(toAuthSubject(user)) : null;
}

// A refresh token rotates on use. Only share an in-flight exchange for that exact token.
const pendingRefreshes = new Map<string, Promise<AuthSession>>();

export function refreshSession(refreshToken: string): Promise<AuthSession> {
  const pending = pendingRefreshes.get(refreshToken);
  if (pending) {
    return pending;
  }

  const exchange = renewSession(refreshToken).finally(() => {
    pendingRefreshes.delete(refreshToken);
  });

  pendingRefreshes.set(refreshToken, exchange);
  return exchange;
}

async function renewSession(refreshToken: string): Promise<AuthSession> {
  const session = await supabase.refreshSession(refreshToken);
  const user = await ensureUser(toAuthSubject(session.user));

  return { ...session, user };
}

/** Sign-out never fails the caller: the lab clears its cookies either way. */
export async function signOut(accessToken: string): Promise<void> {
  await supabase.signOut(accessToken).catch((error: unknown) => {
    logger.warn({ err: error }, "Supabase sign-out failed");
  });
}

export async function startOAuthSignIn(provider: OAuthProvider, redirectTo: string): Promise<OAuthStart> {
  return supabase.startOAuth(provider, redirectTo);
}

export async function completeOAuthSignIn(
  code: string,
  codeVerifier: string,
  flowId?: string | null,
): Promise<AuthSession> {
  const session = await supabase.exchangeCode(code, codeVerifier, flowId);
  const user = await ensureUser(toAuthSubject(session.user));

  return { ...session, user };
}
