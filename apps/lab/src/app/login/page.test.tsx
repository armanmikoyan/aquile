import { expect, it, vi } from "vitest";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { SessionRetry } from "@/components/auth/session-retry";
import Page from "./page";

const session = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({
  cookies: () => new Map([[SESSION_COOKIE, { value: "token" }]]),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect to ${path}`);
  },
}));
vi.mock("@/lib/engine", () => ({ engineRequest: session }));
vi.mock("@/components/login", () => ({ Login: () => null }));
vi.mock("@/lib/site/query", () => ({ getSite: () => ({ entries: {}, assets: {} }) }));

it("keeps login accessible with a rejected cookie", async () => {
  session.mockResolvedValueOnce({ ok: false, status: 401 });
  const page = await Page({ searchParams: Promise.resolve({ next: "/create/video" }) });
  expect(page.props.next).toBe("/create/video");
});

it("redirects home for a verified session", async () => {
  session.mockResolvedValueOnce({ ok: true, data: { user: { id: "user" } } });
  await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect to /");
});

it("honors the verified visitor's safe return path and query", async () => {
  session.mockResolvedValueOnce({ ok: true, data: { user: { id: "user" } } });
  const next = "/create/video?model=test&task=text_to_video";
  await expect(Page({ searchParams: Promise.resolve({ next }) })).rejects.toThrow(`redirect to ${next}`);
});

it.each(["//outside.test", "/\n/outside.test", "/a/..//outside.test", "/login?next=/login"])(
  "falls back home for an unsafe or looping return to %s",
  async (next) => {
    session.mockResolvedValueOnce({ ok: true, data: { user: { id: "user" } } });
    await expect(Page({ searchParams: Promise.resolve({ next }) })).rejects.toThrow(/^redirect to \/$/);
  },
);

it("offers retry for a transient session failure", async () => {
  session.mockResolvedValueOnce({ ok: false, status: 503 });
  const page = await Page({ searchParams: Promise.resolve({ next: "/assets" }) });
  expect(page.type).toBe(SessionRetry);
});
