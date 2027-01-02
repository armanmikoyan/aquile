import type { AuthSession, RefreshSessionRequest } from "@aquile/contracts/auth";
import { engineRequest } from "@/lib/engine";
import { ENGINE_AUTH_PATHS } from "./constants";
import { isRejectedToken } from "./utils";

export async function renewSession(refreshToken: string): Promise<AuthSession | "rejected" | null> {
  const result = await engineRequest<AuthSession>(ENGINE_AUTH_PATHS.refresh, {
    method: "POST",
    body: { refreshToken } satisfies RefreshSessionRequest,
  });
  if (!result.ok) return isRejectedToken(result.status) ? "rejected" : null;
  const session = result.data;
  return session?.user?.id && session.accessToken && session.refreshToken && session.expiresAt ? session : null;
}
