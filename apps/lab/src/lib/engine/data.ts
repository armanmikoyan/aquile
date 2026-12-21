import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { engineRequest } from ".";
import type { EngineRequestOptions, EngineResult } from "./types";

async function accessToken(): Promise<string | null> {
  const store = await cookies();

  return store.get(SESSION_COOKIE)?.value ?? null;
}

const userGet = cache(async (path: string): Promise<unknown> => {
  const token = await accessToken();

  if (!token) return null;

  const result = await engineRequest<unknown>(path, { token });

  return result.ok ? result.data : null;
});

/** The signed-in user's engine data, fetched once per request; null when signed out or on failure. */
export function engineGet<T>(path: string): Promise<T | null> {
  return userGet(path) as Promise<T | null>;
}

/**
 * The signed-in user's media lists, kept in the browser for a few minutes so
 * repeat navigations reuse the rendered output instead of refetching. The
 * private scope is browser-only: nothing is stored in a server cache.
 */
export async function engineUser<T>(path: string): Promise<T | null> {
  "use cache: private";
  cacheTag(USER_MEDIA_TAG);

  const data = await engineGet<T>(path);
  cacheLife({ stale: data === null ? 30 : 300 });

  return data;
}

/** Forward an authenticated request from an action or route handler. */
export async function engineSend<T>(
  path: string,
  options: Omit<EngineRequestOptions, "token">,
): Promise<EngineResult<T>> {
  return engineRequest<T>(path, { ...options, token: await accessToken() });
}
