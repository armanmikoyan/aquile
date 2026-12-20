// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE } from "@/lib/auth/constants";

const engineRequestMock = vi.hoisted(() => vi.fn());
const cookiesMock = vi.hoisted(() => vi.fn());
const cacheLifeMock = vi.hoisted(() => vi.fn());
const cacheTagMock = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, cache: <T extends Function>(fn: T) => fn };
});
vi.mock("next/cache", () => ({
  cacheLife: cacheLifeMock,
  cacheTag: cacheTagMock,
  io: async () => undefined,
}));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
vi.mock(".", () => ({ engineRequest: engineRequestMock }));

import { engineCached, engineGet, engineSend, engineUser } from "./data";

beforeEach(() => {
  engineRequestMock.mockReset();
  cookiesMock.mockResolvedValue({ get: () => undefined });
  cacheLifeMock.mockReset();
  cacheTagMock.mockReset();
});

describe("engine data helpers", () => {
  it("extends caching only for seeded site data without expiring media", async () => {
    const path = "/api/v1/site?v=23&keys=home";
    engineRequestMock.mockResolvedValueOnce({ ok: true, data: { urlsExpireAt: null } });
    await engineCached(path);
    expect(cacheLifeMock).toHaveBeenLastCalledWith({ stale: 3600, revalidate: 86400, expire: 604800 });

    engineRequestMock.mockResolvedValueOnce({ ok: true, data: { urlsExpireAt: "2030-01-01" } });
    await engineCached(path);
    expect(cacheLifeMock).toHaveBeenLastCalledWith("hours");
  });

  it("caches public data for hours on success and briefly on failure", async () => {
    engineRequestMock.mockResolvedValueOnce({ ok: true, data: { models: [] } });
    await expect(engineCached("/api/v1/models")).resolves.toEqual({ models: [] });
    expect(cacheLifeMock).toHaveBeenLastCalledWith("hours");

    engineRequestMock.mockResolvedValueOnce({ ok: false, status: 503, message: "offline" });
    await expect(engineCached("/api/v1/models")).resolves.toBeNull();
    expect(cacheLifeMock).toHaveBeenLastCalledWith("seconds");
    expect(cacheTagMock).not.toHaveBeenCalled();
  });

  it("returns null for user data when signed out", async () => {
    await expect(engineGet("/api/v1/me")).resolves.toBeNull();
    await expect(engineUser("/api/v1/media")).resolves.toBeNull();
    expect(engineRequestMock).not.toHaveBeenCalled();
  });

  it("fetches user data and returns null on engine failures", async () => {
    cookiesMock.mockResolvedValue({
      get: (name: string) => (name === SESSION_COOKIE ? { value: "token" } : undefined),
    });

    engineRequestMock.mockResolvedValueOnce({ ok: true, data: { id: "user" } });
    await expect(engineGet("/api/v1/me")).resolves.toEqual({ id: "user" });
    expect(engineRequestMock).toHaveBeenLastCalledWith("/api/v1/me", { token: "token" });

    engineRequestMock.mockResolvedValueOnce({ ok: false, status: 401, message: "Unauthorized" });
    await expect(engineGet("/api/v1/me")).resolves.toBeNull();

    engineRequestMock.mockResolvedValueOnce({ ok: true, data: [{ id: "media" }] });
    await expect(engineUser("/api/v1/media")).resolves.toEqual([{ id: "media" }]);
    expect(cacheTagMock).toHaveBeenLastCalledWith("user-media");
    expect(cacheLifeMock).toHaveBeenLastCalledWith({ stale: 300 });

    engineRequestMock.mockResolvedValueOnce({ ok: false, status: 503, message: "offline" });
    await expect(engineUser("/api/v1/media")).resolves.toBeNull();
    expect(cacheLifeMock).toHaveBeenLastCalledWith({ stale: 30 });
  });

  it("sends writes with the signed-in user's token", async () => {
    cookiesMock.mockResolvedValue({ get: () => ({ value: "token" }) });
    engineRequestMock.mockResolvedValue({ ok: true, data: undefined });

    await expect(engineSend("/api/v1/generations", { method: "POST", body: { prompt: "hello" } })).resolves.toEqual({
      ok: true,
      data: undefined,
    });
    expect(engineRequestMock).toHaveBeenCalledWith("/api/v1/generations", {
      method: "POST",
      body: { prompt: "hello" },
      token: "token",
    });
  });
});
