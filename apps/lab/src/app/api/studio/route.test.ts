// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { GET } from "./route";
import { SESSION_COOKIE } from "@/lib/auth/constants";

const engineSend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine/data", () => ({ engineSend }));
function request(query: string, signedIn = true) {
  const req = new NextRequest("https://example.test/api/studio?" + query);
  if (signedIn) req.cookies.set(SESSION_COOKIE, "test");
  return GET(req);
}

it("rejects guest and unknown reads before contacting Engine", async () => {
  engineSend.mockClear();
  expect((await request("resource=media", false)).status).toBe(401);
  expect((await request("resource=history&mode=unknown")).status).toBe(400);
  expect((await request("resource=status&ids=invalid")).status).toBe(400);
  expect(engineSend).not.toHaveBeenCalled();
});

it("keeps live results out of HTTP caches", async () => {
  const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  engineSend.mockResolvedValueOnce({ ok: true, data: { generations: [] } });
  const res = await request("resource=status&ids=" + id);
  expect(res.headers.get("cache-control")).toBe("private, no-store");
  expect(engineSend).toHaveBeenCalledWith("/api/v1/generations?ids=" + id, {});
  expect(await res.json()).toMatchObject({ ok: true, generations: [] });
});
