import { expect, it, vi } from "vitest";
import { SESSION_COOKIE } from "@/lib/auth/constants";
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
