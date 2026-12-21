// @vitest-environment node
import { expect, it, vi } from "vitest";
import { getCatalog } from "./query";

const cacheLife = vi.hoisted(() => vi.fn());
const engineRequest = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife, io: async () => undefined }));
vi.mock("@/lib/engine", () => ({ engineRequest }));
vi.mock("./utils", () => ({ toModelOption: vi.fn() }));

it("retries unavailable and empty catalogs quickly", async () => {
  engineRequest
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({ ok: true, data: { offerings: [] } })
    .mockResolvedValueOnce({ ok: true, data: { offerings: [{}] } });
  for (const profile of ["seconds", { stale: 30, revalidate: 30, expire: 60 }, "minutes"]) {
    await getCatalog();
    expect(cacheLife).toHaveBeenLastCalledWith(profile);
  }
});
