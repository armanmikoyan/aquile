// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMock } from "@/test/mocks/fetch";
import { OAUTH_COOKIE } from "./constants";
import { startOAuth } from "./utils";

beforeEach(() => {
  vi.stubEnv("ENGINE_URL", "http://engine.test");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("startOAuth", () => {
  it("sends the public callback URL to the engine", async () => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ url: "https://provider.test/auth", codeVerifier: "verifier", flowId: "flow" }), {
        status: 200,
      }),
    );
    const request = new NextRequest("http://0.0.0.0:3000/api/auth/oauth/google", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ next: "/create/video" }),
    });

    const response = await startOAuth(request, "google");
    const name = response.cookies.getAll()[0].name;
    expect(name).toMatch(/^auth\.oauth\.[\da-f-]{36}$/);
    const attempt = name.slice(OAUTH_COOKIE.length + 1);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://engine.test/api/v1/auth/oauth/google",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ redirectTo: `http://localhost:3000/api/auth/callback?attempt=${attempt}` }),
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ url: "https://provider.test/auth" });
  });
});
