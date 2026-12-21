import { describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const cookiesMock = vi.hoisted(() => vi.fn());
const engineRequestMock = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({ cookies: cookiesMock }));

vi.mock("@/lib/engine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/engine")>();

  return { ...actual, engineRequest: engineRequestMock };
});

const ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const context = { params: Promise.resolve({ id: ID }) };

function signedIn() {
  cookiesMock.mockResolvedValue({ get: () => ({ value: "token" }) });
}

describe("media route", () => {
  it("requires a session", async () => {
    cookiesMock.mockResolvedValue({ get: () => undefined });

    const response = await GET(new Request("http://lab.test"), context);

    expect(response.status).toBe(401);
    expect(engineRequestMock).not.toHaveBeenCalled();
  });

  it("redirects to a fresh signed asset URL", async () => {
    signedIn();
    engineRequestMock.mockResolvedValue({ ok: true, data: { asset: { id: ID, url: "https://media.test/signed" } } });

    const response = await GET(new Request("http://lab.test"), context);

    expect(engineRequestMock).toHaveBeenCalledWith(`/api/v1/media/${ID}`, { token: "token" });
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://media.test/signed");
  });

  it("routes download requests to the engine download endpoint", async () => {
    signedIn();
    engineRequestMock.mockResolvedValue({
      ok: true,
      data: { asset: { id: ID, url: "https://media.test/download" } },
    });

    const response = await GET(new Request("http://lab.test/api/media/id?download=1"), context);

    expect(engineRequestMock).toHaveBeenCalledWith(`/api/v1/media/${ID}/download-url`, { token: "token" });
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://media.test/download");
  });

  it("returns not found when the asset has no signed URL", async () => {
    signedIn();
    engineRequestMock.mockResolvedValue({ ok: true, data: { asset: { id: ID, url: null } } });

    const response = await GET(new Request("http://lab.test"), context);

    expect(response.status).toBe(404);
  });

  it("passes through an engine failure", async () => {
    signedIn();
    engineRequestMock.mockResolvedValue({ ok: false, status: 404, message: "Asset not found." });

    const response = await GET(new Request("http://lab.test"), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Asset not found." });
  });
});
