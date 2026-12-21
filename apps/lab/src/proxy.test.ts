import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth/constants";
import { OAUTH_COOKIE } from "@/lib/auth/oauth/constants";
import { fetchMock } from "@/test/mocks/fetch";
import { proxy } from "./proxy";

function request(path: string, cookies: Record<string, string> = {}, method = "GET") {
  const headers = new Headers();

  if (Object.keys(cookies).length > 0) {
    headers.set(
      "cookie",
      Object.entries(cookies)
        .map(([name, value]) => `${name}=${value}`)
        .join("; "),
    );
  }

  return new NextRequest(new URL(path, "http://localhost:3000"), { headers, method });
}

const SESSION = {
  accessToken: "fresh-access",
  refreshToken: "fresh-refresh",
  expiresAt: Math.floor(Date.now() / 1000) + 3600,
  user: { id: "u1", email: "a@b.c", avatarUrl: null },
};

beforeEach(() => {
  vi.stubEnv("ENGINE_URL", "http://engine.test");
});

describe("settings gate", () => {
  it("sends a signed-out visitor to login with a return path", async () => {
    const response = await proxy(request("/settings/account"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fsettings%2Faccount");
  });

  it("keeps the query string in the return path", async () => {
    const response = await proxy(request("/settings/billing?tab=usage"));

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fsettings%2Fbilling%3Ftab%3Dusage",
    );
  });

  it("lets a visitor with an access cookie through without refreshing", async () => {
    const response = await proxy(request("/settings/account", { [SESSION_COOKIE]: "jwt" }));

    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("session refresh", () => {
  it.each(["session", "sessions", "challenges", "callback"])(
    "does not race a session mutation at %s",
    async (route) => {
      const response = await proxy(
        request(
          `/api/auth/${route}`,
          { [REFRESH_COOKIE]: "old-refresh" },
          route === "session" ? "DELETE" : route === "callback" ? "GET" : "POST",
        ),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(response.cookies.getAll()).toHaveLength(0);
    },
  );

  it("swaps a refresh cookie for a new session on the request and the response", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(SESSION), { status: 200 }));

    const response = await proxy(request("/settings/account", { [REFRESH_COOKIE]: "old-refresh" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "http://engine.test/api/v1/auth/session/refreshes",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ refreshToken: "old-refresh" }) }),
    );
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-request-cookie")).toContain("fresh-access");
    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("fresh-access");
    expect(response.cookies.get(REFRESH_COOKIE)?.value).toBe("fresh-refresh");
  });

  it("clears a rejected session and gates settings", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: "bad" }), { status: 401 }));

    const response = await proxy(request("/settings/account", { [REFRESH_COOKIE]: "revoked" }));

    expect(response.status).toBe(307);
    expect(response.cookies.get(REFRESH_COOKIE)?.value).toBe("");
  });

  it("keeps the cookies when the engine is down", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));

    const response = await proxy(request("/assets", { [REFRESH_COOKIE]: "old-refresh" }));

    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.cookies.get(REFRESH_COOKIE)).toBeUndefined();
  });
});

describe("oauth callback fallback", () => {
  it("recovers the sole pending attempt when the site fallback drops the identifier", async () => {
    const response = await proxy(request("/?code=abc", { [`${OAUTH_COOKIE}.only`]: "pending" }));
    expect(response.headers.get("location")).toBe("http://localhost:3000/api/auth/callback?code=abc&attempt=only");
  });

  it("forwards a code on the home page to the callback route while an oauth flow is pending", async () => {
    const response = await proxy(request("/?code=abc", { [OAUTH_COOKIE]: "pending" }));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/api/auth/callback?code=abc");
  });

  it("leaves the home page alone without a pending oauth flow", async () => {
    const response = await proxy(request("/?code=abc"));

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("studio routing", () => {
  it("leaves a known studio alone", async () => {
    for (const mode of ["video", "image", "audio"]) {
      expect((await proxy(request(`/create/${mode}`))).headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("404s an unknown studio and the bare section", async () => {
    for (const path of ["/create/unknown", "/create"]) {
      const response = await proxy(request(path));

      expect(response.status).toBe(404);
      expect(response.headers.get("x-middleware-rewrite")).toContain("/_not-found");
    }
  });

  it("leaves deeper paths and other sections alone", async () => {
    expect((await proxy(request("/create/video/abc"))).headers.get("x-middleware-next")).toBe("1");
    expect((await proxy(request("/assets"))).headers.get("x-middleware-next")).toBe("1");
  });
});
