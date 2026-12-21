import { afterEach, describe, expect, it, vi } from "vitest";
import { runwareAdapter } from ".";

vi.mock("@/infra/logger", () => ({ logger: { warn: vi.fn() } }));

const targets = [{ providerModelKey: "one" }, { providerModelKey: "two" }];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Runware catalog lookup", () => {
  it("syncs public models without credentials, retaining failed lookups and retiring missing models", async () => {
    vi.stubEnv("RUNWARE_API_KEY", "");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json([
          { air: "one", schema: "one.json" },
          { air: "two", schema: "two.json" },
        ]),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({
          info: { "x-air-id": "two", "x-status": "live", "x-capabilities": ["text-to-image"] },
          components: {
            schemas: {
              RequestBody: {
                items: {
                  allOf: [{ title: "1K (1:1)", properties: { width: { const: 1024 }, height: { const: 1024 } } }],
                },
              },
            },
          },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(runwareAdapter.fetchModelUpdates([...targets, { providerModelKey: "gone" }])).resolves.toMatchObject([
      { providerModelKey: "two", active: true },
      { providerModelKey: "gone", active: false },
    ]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://runware.ai/docs/models/index.json",
      "one.json",
      "two.json",
    ]);
    for (const [, options] of fetchMock.mock.calls) expect(Object.keys(options)).toEqual(["signal"]);
  });

  it("keeps prior availability when the index has no matching models", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{ air: "other", schema: "other.json" }])));
    await expect(runwareAdapter.fetchModelUpdates(targets)).rejects.toMatchObject({ status: 502 });
  });

  it("does not disable the entire catalog on an empty index", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));
    await expect(runwareAdapter.fetchModelUpdates(targets)).rejects.toMatchObject({ status: 502 });
  });
});
