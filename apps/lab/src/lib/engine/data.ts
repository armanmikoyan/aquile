import { cache } from "react";
import { cacheLife, cacheTag, io } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/app/api/auth/constants";
import { engineRequest } from ".";
import type { EngineRequestOptions, EngineResult } from "./types";

async function accessToken(): Promise<string | null> {
  const store = await cookies();

  return store.get(SESSION_COOKIE)?.value ?? null;
}

/**
 * Public engine data shared by every visitor, cached on the server. It is
 * resolved at request time (never during the build), so the lab image does not
 * need a live engine to compile; a failure is cached briefly so it retries.
 */
async function cachedPublic<T>(path: string): Promise<T | null> {
  "use cache";

  const result = await engineRequest<T>(path);

  if (!result.ok) {
    cacheLife("seconds");
    return null;
  }

  cacheLife("hours");
  return result.data;
}

export async function engineCached<T>(path: string): Promise<T | null> {
  await io();

  return cachedPublic<T>(path);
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
  cacheTag("user-media");
  cacheLife({ stale: 300 });

  const token = await accessToken();

  if (!token) return null;

  const result = await engineRequest<T>(path, { token });

  return result.ok ? result.data : null;
}

/** A write as the signed-in user, for server actions. */
export async function engineSend<T>(
  path: string,
  options: Omit<EngineRequestOptions, "token">,
): Promise<EngineResult<T>> {
  return engineRequest<T>(path, { ...options, token: await accessToken() });
}
