import { NextResponse, type NextRequest } from "next/server";
import { engineRequest, errorResponse } from "@/lib/engine";
import { ENGINE_AUTH_PATHS } from "@/lib/auth/constants";
import { publicOrigin } from "@/lib/auth/origin";
import { safeNext } from "@/lib/auth/utils";
import { setOAuthCookie } from "./cookies";
import { OAUTH_PROVIDERS } from "./constants";
import type { OAuthProvider, OAuthStart } from "@aquile/contracts/auth";

export function isOAuthProvider(value: string): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

export async function startOAuth(request: NextRequest, provider: OAuthProvider) {
  const body = (await request.json().catch(() => ({}))) as { next?: unknown } | null;
  const next = safeNext(body?.next);
  // One verifier per attempt: two tabs can start and finish in either order.
  const attempt = crypto.randomUUID();
  const redirectTo = `${publicOrigin(request)}/api/auth/callback?attempt=${attempt}`;

  const result = await engineRequest<OAuthStart>(ENGINE_AUTH_PATHS.oauth[provider], {
    method: "POST",
    body: { redirectTo },
  });

  if (!result.ok) return errorResponse(result);

  const response = NextResponse.json({ url: result.data.url });
  setOAuthCookie(response, attempt, {
    codeVerifier: result.data.codeVerifier,
    flowId: result.data.flowId,
    next,
  });

  return response;
}
