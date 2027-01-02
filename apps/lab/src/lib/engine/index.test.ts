// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EngineErrorResponse } from "@aquile/contracts/errors";
import { fetchMock } from "@/test/mocks/fetch";
import { engineRequest, errorResponse } from ".";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("engineRequest", () => {
  it("reads the Engine error contract and trusts the HTTP status", async () => {
    vi.stubEnv("ENGINE_URL", "https://engine.test");
    const body: EngineErrorResponse = {
      error: { message: "Session expired", status: 401 },
    };

    fetchMock.mockResolvedValueOnce(Response.json(body, { status: 401 }));

    const result = await engineRequest("/api/v1/billing/balance");

    expect(result).toEqual({ ok: false, ...body.error });
  });

  it("returns a configuration failure without fetching when ENGINE_URL is unset", async () => {
    vi.stubEnv("ENGINE_URL", "");
    const result = await engineRequest("/api/v1/tools");

    expect(result).toEqual({ ok: false, status: 503, message: "The service is not configured." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the request with options and returns the JSON payload", async () => {
    vi.stubEnv("ENGINE_URL", "https://engine.test///");
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ tools: ["video"] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await engineRequest<{ tools: string[] }>("/api/v1/tools", {
      method: "POST",
      token: "token-1",
      headers: { "x-custom": "custom" },
      body: { name: "demo" },
    });

    expect(result).toEqual({ ok: true, data: { tools: ["video"] } });
    expect(fetchMock).toHaveBeenLastCalledWith("https://engine.test/api/v1/tools", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        authorization: "Bearer token-1",
        "x-custom": "custom",
      },
      signal: expect.any(AbortSignal),
      body: JSON.stringify({ name: "demo" }),
      cache: "no-store",
    });
  });

  it.each(["GET", "POST", "DELETE"])("bounds %s including stalled response bodies", async (method) => {
    vi.stubEnv("ENGINE_URL", "https://engine.test");
    const controller = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    fetchMock.mockImplementationOnce(async () => {
      controller.abort();
      return Response.json({});
    });

    expect(await engineRequest("/api/v1/media", { method })).toMatchObject({ ok: false, status: 504 });
  });

  it("handles an empty 204 response", async () => {
    vi.stubEnv("ENGINE_URL", "https://engine.test");
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(engineRequest("/api/v1/generations/1", { method: "DELETE" })).resolves.toEqual({
      ok: true,
      data: undefined,
    });
  });

  it.each([
    ["plain string body", new Response(JSON.stringify("Plain failure"), { status: 400 }), "Plain failure"],
    ["string error", new Response(JSON.stringify({ error: "Error field" }), { status: 400 }), "Error field"],
    [
      "nested error message",
      new Response(JSON.stringify({ error: { message: "Nested message" } }), { status: 400 }),
      "Nested message",
    ],
    ["top-level message", new Response(JSON.stringify({ message: "Top message" }), { status: 400 }), "Top message"],
    ["invalid JSON", new Response("not-json", { status: 500 }), "The request could not be completed."],
    ["empty object", new Response(JSON.stringify({}), { status: 400 }), "The request could not be completed."],
  ])("extracts the failure message from a %s", async (_label, response, message) => {
    vi.stubEnv("ENGINE_URL", "https://engine.test");
    fetchMock.mockResolvedValueOnce(response);

    await expect(engineRequest("/api/v1/fail")).resolves.toEqual({ ok: false, status: response.status, message });
  });

  it("returns an availability failure when fetch throws", async () => {
    vi.stubEnv("ENGINE_URL", "https://engine.test");
    fetchMock.mockRejectedValueOnce(new Error("offline"));

    await expect(engineRequest("/api/v1/tools")).resolves.toEqual({
      ok: false,
      status: 503,
      message: "The service is unavailable.",
    });
  });
});

describe("errorResponse", () => {
  it("keeps a client error status and message", async () => {
    const response = errorResponse({ ok: false, status: 404, message: "Asset not found." });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Asset not found." });
  });

  it("hides server failures and maps out-of-range statuses to 502", async () => {
    const server = errorResponse({ ok: false, status: 503, message: "Internal details" });
    expect(server.status).toBe(503);
    await expect(server.json()).resolves.toEqual({ error: "The request could not be completed." });

    const invalid = errorResponse({ ok: false, status: 200, message: "Bad status" });
    expect(invalid.status).toBe(502);
    await expect(invalid.json()).resolves.toEqual({ error: "The request could not be completed." });
  });
});
