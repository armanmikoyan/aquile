import type { OAuthProvider } from "@aquile/contracts/auth";
import { GOOGLE_ONE_TAP_OPTIONS } from "./constants";
import type {
  ErrorMessageBody,
  GoogleAccountsId,
  GoogleCredentialResponse,
  GoogleNonce,
  OAuthStartResult,
  OAuthUrlResponse,
} from "./types";

export async function readMessage(
  response: Response,
  fallback = "The request could not be completed.",
): Promise<string> {
  if (response.status >= 500) return fallback;

  try {
    const body = (await response.json()) as ErrorMessageBody;

    if (typeof body.error === "string" && body.error) return body.error;
  } catch {
    return fallback;
  }

  return fallback;
}

export function navigate(url: string): void {
  window.location.assign(url);
}

export function replacePage(url: string): void {
  window.location.replace(url);
}

export function reloadPage(): void {
  window.location.reload();
}

export async function startOAuthSignIn(
  provider: OAuthProvider,
  next: string,
  fallback: string,
): Promise<OAuthStartResult> {
  try {
    const response = await fetch(`/api/auth/oauth/${provider}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ next }),
    });

    if (!response.ok) return { ok: false, error: await readMessage(response, fallback) };

    const body = (await response.json()) as OAuthUrlResponse;

    if (typeof body.url !== "string" || !body.url) return { ok: false, error: fallback };

    return { ok: true, url: body.url };
  } catch {
    return { ok: false, error: fallback };
  }
}

async function signInWithGoogleCredential(credential: string, nonce: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch("/api/auth/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ credential, nonce }),
      signal,
    });

    return response.ok;
  } catch {
    return false;
  }
}

export async function startGoogleOneTap(
  googleId: GoogleAccountsId,
  clientId: string,
  signal: AbortSignal,
  onResult: (success: boolean) => void,
): Promise<void> {
  try {
    const { nonce, hashedNonce } = await createGoogleNonce();
    if (signal.aborted) return;

    googleId.initialize({
      ...GOOGLE_ONE_TAP_OPTIONS,
      client_id: clientId,
      callback: async (response: GoogleCredentialResponse) => {
        if (!response.credential || signal.aborted) return;
        const success = await signInWithGoogleCredential(response.credential, nonce, signal);
        if (!signal.aborted) onResult(success);
      },
      nonce: hashedNonce,
    });

    googleId.prompt();
  } catch {
    if (!signal.aborted) onResult(false);
  }
}

export function supportsGoogleOneTap(): boolean {
  return (
    window.isSecureContext !== false &&
    typeof globalThis.crypto?.subtle?.digest === "function" &&
    typeof globalThis.crypto?.getRandomValues === "function"
  );
}

export async function createGoogleNonce(): Promise<GoogleNonce> {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  const hashedNonce = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return { nonce, hashedNonce };
}
