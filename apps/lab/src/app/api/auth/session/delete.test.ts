// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth/constants";
import { OAUTH_COOKIE } from "@/lib/auth/oauth/constants";
import { fetchMock } from "@/test/mocks/fetch";
import { DELETE } from "./route";

const after = vi.hoisted(() => vi.fn());
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after }));
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: () => ({ value: "access" }),
    getAll: () => [{ name: OAUTH_COOKIE }, { name: `${OAUTH_COOKIE}.pending` }, { name: "theme" }],
  }),
}));

afterEach(() => vi.unstubAllEnvs());

it("acknowledges local cookie deletion without waiting on remote revocation", async () => {
  vi.stubEnv("ENGINE_URL", "https://engine.test");
  const response = await DELETE();

  expect(response.status).toBe(204);
  for (const name of [SESSION_COOKIE, REFRESH_COOKIE, OAUTH_COOKIE, `${OAUTH_COOKIE}.pending`]) {
    expect(response.cookies.get(name)).toMatchObject({ value: "", maxAge: 0, path: "/" });
  }
  expect(response.cookies.has("theme")).toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockRejectedValueOnce(new Error("offline"));
  await after.mock.calls[0][0]();
  expect(fetchMock).toHaveBeenCalledWith(
    "https://engine.test/api/v1/auth/session",
    expect.objectContaining({ method: "DELETE" }),
  );
});
