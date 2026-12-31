// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth/constants";
import { fetchMock } from "@/test/mocks/fetch";
import { GET } from "./route";

const store = vi.hoisted(() => new Map<string, { value: string }>());
vi.mock("next/headers", () => ({ cookies: () => store }));

beforeEach(() => {
  vi.stubEnv("ENGINE_URL", "https://engine.test");
  store.clear();
});

afterEach(() => vi.unstubAllEnvs());

it("only reports signed-out when no session remains", async () => {
  const response = await GET();
  await expect(response.json()).resolves.toEqual({ user: null });
  expect(response.headers.get("cache-control")).toContain("no-store");
});

it("keeps a refresh-only session retryable on a refresh outage", async () => {
  store.set(REFRESH_COOKIE, { value: "refresh" });
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.cookies.getAll()).toHaveLength(0);
});

it("does not clear cookies on an engine outage", async () => {
  store.set(SESSION_COOKIE, { value: "access" });
  fetchMock.mockRejectedValueOnce(new Error("offline"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.cookies.getAll()).toHaveLength(0);
});

it("expires both cookies when the engine rejects the token", async () => {
  store.set(SESSION_COOKIE, { value: "access" });
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
  const response = await GET();
  await expect(response.json()).resolves.toEqual({ user: null });
  expect(response.cookies.get(SESSION_COOKIE)?.maxAge).toBe(0);
  expect(response.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
});

it.each([true, false])("renews the session once with an expired access cookie present: %s", async (present) => {
  store.set(REFRESH_COOKIE, { value: "refresh" });
  if (present) {
    store.set(SESSION_COOKIE, { value: "expired" });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
  }
  const user = { id: "u1" };
  fetchMock.mockResolvedValueOnce(
    Response.json({
      user,
      accessToken: "new-access",
      refreshToken: "rotated",
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
  const response = await GET();
  expect(fetchMock).toHaveBeenCalledTimes(present ? 2 : 1);
  await expect(response.json()).resolves.toEqual({ user });
  expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("new-access");
  expect(response.cookies.get(REFRESH_COOKIE)?.value).toBe("rotated");
});

it("ends a rejected refresh without asking the browser to retry", async () => {
  store.set(REFRESH_COOKIE, { value: "revoked" });
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 400 }));
  const response = await GET();
  await expect(response.json()).resolves.toEqual({ user: null });
  expect(response.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
});
