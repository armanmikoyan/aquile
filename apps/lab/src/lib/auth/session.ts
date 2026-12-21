import { cookies } from "next/headers";
import type { SessionUser } from "@aquile/contracts/auth";
import { engineRequest } from "@/lib/engine";
import { ENGINE_AUTH_PATHS, REFRESH_COOKIE, SESSION_COOKIE } from "./constants";
import { isRejectedToken } from "./utils";

export async function readSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  // Proxy removes rejected refresh cookies. A remaining one means the
  // refresh could not complete, not that this visitor signed out.
  if (!token) return store.get(REFRESH_COOKIE)?.value ? "unavailable" : null;

  const result = await engineRequest<{ user: SessionUser }>(ENGINE_AUTH_PATHS.session, { token });

  if (!result.ok) return isRejectedToken(result.status) ? "rejected" : "unavailable";
  return result.data?.user?.id ? result.data.user : "unavailable";
}
