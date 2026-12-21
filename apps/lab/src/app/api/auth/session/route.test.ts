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

it("keeps a refresh-only session retryable after proxy cannot refresh", async () => {
  store.set(REFRESH_COOKIE, { value: "refresh" });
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
