// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { getGenerationStatuses, loadMediaPage } from "./client";

afterEach(() => vi.unstubAllGlobals());
describe("Studio reads", () => {
  it("shares concurrent polls but requests fresh data next time", async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true, generations: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all([getGenerationStatuses(["b", "a"]), getGenerationStatuses(["a", "b"])]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/studio?resource=status&ids=a%2Cb", { cache: "no-store" });
    await getGenerationStatuses(["a", "b"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("allows retry after a network failure", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json({ ok: true, items: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(loadMediaPage({ cursor: null })).rejects.toThrow("offline");
    await expect(loadMediaPage({ cursor: null })).resolves.toMatchObject({ ok: true });
  });
});

it("splits large queues at the Engine batch limit", async () => {
  const fetchMock = vi.fn(async () => Response.json({ ok: true, generations: [] }));
  vi.stubGlobal("fetch", fetchMock);
  await getGenerationStatuses(Array.from({ length: 21 }, (_, i) => String(i)));
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
