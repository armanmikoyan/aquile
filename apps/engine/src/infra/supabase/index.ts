import { createClient, type Provider, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "@/infra/config";
import type { OAuthStart, SupabaseSession, SupabaseUser } from "./types";
import { authOptions, avatarFromMetadata, createVerifierStorage, mapSession, throwAuthError } from "./utils";

// Even without persistence, the SDK retains a session and coalesces concurrent
// refreshes per client. Only explicit-token claims checks can share a client.
let claimsClient: SupabaseClient | undefined;

function createAuthClient(deadline?: AbortSignal): SupabaseClient {
  if (!deadline) {
    return createClient(config.supabaseUrl(), config.supabaseKey(), authOptions());
  }

  return createClient(config.supabaseUrl(), config.supabaseKey(), {
    ...authOptions(),
    global: {
      fetch: (input, init) => {
        const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
        return fetch(input, { ...init, signal });
      },
    },
  });
}

// The SDK can throw during JSON parsing before it returns invalid_jwt.
// Check syntax only. Supabase still verifies every token we accept.
function hasTokenStructure(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[2]) return false;

  try {
    return parts.slice(0, 2).every((part) => {
      const value: unknown = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
      return typeof value === "object" && value !== null && !Array.isArray(value);
    });
  } catch {
    return false;
  }
}

export async function verifyAccessToken(accessToken: string): Promise<SupabaseUser | null> {
  if (!hasTokenStructure(accessToken)) return null;

  claimsClient ??= createAuthClient();
  const { data, error } = await claimsClient.auth.getClaims(accessToken);

  if (error) {
    if (error.status === 401 || error.status === 403 || error.code === "invalid_jwt") return null;

    throw error;
  }

  if (!data) return null;

  const metadata = (data.claims as { user_metadata?: unknown }).user_metadata;

  return { id: data.claims.sub, email: data.claims.email, avatarUrl: avatarFromMetadata(metadata) };
}

export async function sendOtpCode(email: string): Promise<void> {
  const { error } = await createAuthClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (error) throwAuthError(error, "Could not send the code");
}

export async function signInWithGoogleIdToken(token: string, nonce: string): Promise<SupabaseSession> {
  const { data, error } = await createAuthClient().auth.signInWithIdToken({
    provider: "google",
    token,
    nonce,
  });

  if (error) throwAuthError(error, "Could not sign in with Google");

  return mapSession(data.session);
}

export async function verifyOtpCode(email: string, token: string): Promise<SupabaseSession> {
  const { data, error } = await createAuthClient().auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error) throwAuthError(error, "Could not verify the code");

  return mapSession(data.session);
}

export async function refreshSession(refreshToken: string): Promise<SupabaseSession> {
  const deadline = AbortSignal.timeout(8_000);
  const { data, error } = await createAuthClient(deadline).auth.refreshSession({ refresh_token: refreshToken });

  if (deadline.aborted || (error && !error.status)) {
    throw Object.assign(new Error("Session refresh unavailable"), { status: 503 });
  }

  if (error) throwAuthError(error, "Could not refresh the session");

  return mapSession(data.session);
}

export async function signOut(accessToken: string): Promise<void> {
  const base = config.supabaseUrl().replace(/\/$/, "");

  const response = await fetch(`${base}/auth/v1/logout`, {
    method: "POST",
    headers: {
      apikey: config.supabaseKey(),
      authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) throwAuthError({ status: response.status }, "Could not sign out");
}

export async function startOAuth(provider: Provider, redirectTo: string): Promise<OAuthStart> {
  const verifier = createVerifierStorage();

  const oauth = createClient(config.supabaseUrl(), config.supabaseKey(), {
    auth: { ...authOptions().auth, persistSession: true, storage: verifier.storage },
  });

  const { data, error } = await oauth.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });

  if (error || !data.url) throwAuthError(error, "Could not start sign in");

  return {
    url: data.url,
    codeVerifier: verifier.read(),
    flowId: data.flowId ?? null,
  };
}

export async function exchangeCode(
  code: string,
  codeVerifier: string,
  flowId?: string | null,
): Promise<SupabaseSession> {
  const verifier = createVerifierStorage(codeVerifier);

  const oauth = createClient(config.supabaseUrl(), config.supabaseKey(), {
    auth: { ...authOptions().auth, persistSession: true, storage: verifier.storage },
  });

  const { data, error } = await oauth.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);

  if (error) throwAuthError(error, "Could not complete sign in");

  return mapSession(data.session);
}
