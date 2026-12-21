// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OAUTH_COOKIE } from "@/lib/auth/oauth/constants";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { fetchMock } from "@/test/mocks/fetch";
import { GET } from "./route";

beforeEach(() => {
  vi.stubEnv("ENGINE_URL", "https://engine.test");
  vi.stubEnv("SITE_URL", "https://lab.test");
});

afterEach(() => vi.unstubAllEnvs());

function callback(query: string) {
  const request = new NextRequest(`https://lab.test/api/auth/callback?${query}`);
  for (const id of ["one", "two"]) {
    request.cookies.set(
      `${OAUTH_COOKIE}.${id}`,
      JSON.stringify({
        codeVerifier: `verifier-${id}`,
        flowId: `flow-${id}`,
        next: `/assets?filter=${id}`,
      }),
    );
  }
  return GET(request);
}

it("exchanges and consumes only the verifier named by the callback", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({
      accessToken: "access",
      refreshToken: "refresh",
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
  const response = await callback("code=code&attempt=two");

  expect(fetchMock).toHaveBeenCalledWith(
    "https://engine.test/api/v1/auth/callback",
    expect.objectContaining({
      body: JSON.stringify({ code: "code", codeVerifier: "verifier-two", flowId: "flow-two" }),
    }),
  );
  expect(response.headers.get("location")).toBe("https://lab.test/assets?filter=two");
  expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("access");
  expect(response.cookies.get(`${OAUTH_COOKIE}.two`)?.maxAge).toBe(0);
  expect(response.cookies.get(`${OAUTH_COOKIE}.one`)).toBeUndefined();
});

it("preserves the matching destination on provider errors", async () => {
  const response = await callback("error=denied&attempt=one");
  expect(new URL(response.headers.get("location")!).searchParams.get("next")).toBe("/assets?filter=one");
  expect(response.cookies.get(`${OAUTH_COOKIE}.one`)?.maxAge).toBe(0);
  expect(response.cookies.get(`${OAUTH_COOKIE}.two`)).toBeUndefined();
});

it.each(["code=ambiguous", "code=missing&attempt=unknown"])(
  "leaves unrelated attempts untouched for %s",
  async (query) => {
    const response = await callback(query);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://lab.test/login?error=callback");
    expect(response.cookies.getAll()).toHaveLength(0);
  },
);
