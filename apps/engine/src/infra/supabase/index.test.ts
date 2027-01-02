import { afterEach, expect, it, vi } from "vitest";
import { refreshSession, verifyAccessToken } from "./index";

vi.mock("@/infra/config", () => ({
  config: { supabaseUrl: () => "https://auth.invalid", supabaseKey: () => "test-key" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps simultaneous refreshes for different users isolated in the Supabase SDK", async () => {
  // Exercise the real SDK, stubbing only its HTTP transport.
  const transport = vi.fn(async (_url: string, init: RequestInit) => {
    const { refresh_token: id } = JSON.parse(String(init.body)) as { refresh_token: string };
    return Response.json({
      access_token: `access-${id}`,
      refresh_token: `new-${id}`,
      expires_in: 3600,
      token_type: "bearer",
      user: { id },
    });
  });
  vi.stubGlobal("fetch", transport);

  const sessions = await Promise.all([refreshSession("first"), refreshSession("second")]);

  expect(sessions).toMatchObject([
    { accessToken: "access-first", refreshToken: "new-first", user: { id: "first" } },
    { accessToken: "access-second", refreshToken: "new-second", user: { id: "second" } },
  ]);
  expect(transport).toHaveBeenCalledTimes(2);
});

it.each(["invalid", "YWJj.YWJj.YWJj", "bnVsbA.bnVsbA.YWJj"])(
  "treats a malformed access cookie as a rejected token (%s)",
  async (token) => {
    const network = vi.fn();
    vi.stubGlobal("fetch", network);

    await expect(verifyAccessToken(token)).resolves.toBeNull();
    expect(network).not.toHaveBeenCalled();
  },
);
