// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { issueGrant } from "@/lib/mcp/access";
import { POST } from "./route";

const engine = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine", () => ({ engineRequest: engine }));
vi.mock("server-only", () => ({}));
beforeEach(() => {
  vi.stubEnv("MCP_GRANT_KEY", "23".repeat(32));
  engine.mockReset().mockResolvedValue({ ok: true, data: { generation: { id: "example" } } });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function rpc(method: string, params: object = {}, key = "", origin = "") {
  const response = await POST(
    new Request("https://aquile.ai/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        cookie: "auth.session=ignored",
        ...(key ? { Authorization: "Bearer " + key } : {}),
        ...(origin ? { origin } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  return { status: response.status, body: await response.json().catch(() => null) };
}
it("initializes and exposes public tools without ambient cookies", async () => {
  const init = await rpc("initialize", {
    protocolVersion: "2025-11-25",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  expect(init.body.result.serverInfo.name).toBe("aquile");
  const list = await rpc("tools/list");
  expect(list.body.result.tools.map((t: { name: string }) => t.name)).toEqual(["list_models", "quote"]);
  await rpc("tools/call", { name: "generate", arguments: {} });
  expect(engine).not.toHaveBeenCalled();
});
it("separates read-only and paid access", async () => {
  const key = issueGrant("private", 0);
  const list = await rpc("tools/list", {}, key);
  expect(list.body.result.tools).toHaveLength(4);
  await rpc("tools/call", { name: "get_balance", arguments: {} }, key);
  expect(engine).toHaveBeenCalledWith("/api/v1/billing/balance", { token: "private" });
});
it("rejects excessive prices and reuses one job key on retries", async () => {
  const key = issueGrant("private", 500000);
  const call = (maxPriceMicros: number) =>
    rpc(
      "tools/call",
      {
        name: "generate",
        arguments: {
          prompt: "clouds",
          modelId: "demo",
          settings: { mode: "image", resolution: "1k", aspectRatio: "1:1" },
          maxPriceMicros,
        },
      },
      key,
    );
  await call(500001);
  expect(engine).not.toHaveBeenCalled();
  await call(500000);
  await call(500000);
  expect(engine).toHaveBeenCalledTimes(2);
  expect(engine.mock.calls[0][1].headers["Idempotency-Key"]).toMatch(/^mcp-/);
  expect(engine.mock.calls[0]).toEqual(engine.mock.calls[1]);
});
it("rejects foreign origins, altered keys and expired keys", async () => {
  const key = issueGrant("private", 0);
  expect((await rpc("tools/list", {}, key, "https://example.org")).status).toBe(403);
  expect((await rpc("tools/list", {}, key + "abc")).status).toBe(401);
  vi.useFakeTimers();
  vi.advanceTimersByTime(900001);
  expect((await rpc("tools/list", {}, key)).status).toBe(401);
});

it("lists model capabilities and quotes settings without sending account credentials", async () => {
  const model = { id: "demo", name: "Demo", capabilities: { modes: ["video"] } };
  engine
    .mockResolvedValueOnce({ ok: true, data: { offerings: [{ model }] } })
    .mockResolvedValueOnce({ ok: true, data: { quote: { totalMicros: 400000 } } });
  const list = await rpc("tools/call", { name: "list_models", arguments: { mode: "video" } });
  expect(JSON.parse(list.body.result.content[0].text)).toEqual([model]);
  expect(engine).toHaveBeenCalledWith("/api/v1/offerings?mode=video");
  const quote = await rpc("tools/call", {
    name: "quote",
    arguments: {
      modelId: model.id,
      settings: { mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 5 },
    },
  });
  expect(JSON.parse(quote.body.result.content[0].text).quote.totalMicros).toBe(400000);
  expect(engine).toHaveBeenCalledWith(
    "/api/v1/pricing/quote?kind=create&modelId=demo&mode=video&resolution=720p&aspectRatio=16%3A9&durationSeconds=5",
  );
});

it("keeps public tools available without a grant secret and fails closed for private calls", async () => {
  const key = issueGrant("private", 0);
  vi.stubEnv("MCP_GRANT_KEY", "");
  expect((await rpc("tools/list")).body.result.tools).toHaveLength(2);
  expect((await rpc("tools/list", {}, key)).status).toBe(401);
});
