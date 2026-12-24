// @vitest-environment node
import { expect, it, vi } from "vitest";
import { getCatalog } from "./query";
import { catalogSnapshot } from "./snapshot";

const cacheLife = vi.hoisted(() => vi.fn());
const engineRequest = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife, io: async () => undefined }));
vi.mock("@/lib/engine", () => ({ engineRequest }));

it("retries unavailable and empty catalogs quickly", async () => {
  engineRequest
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({ ok: true, data: { offerings: [] } })
    .mockResolvedValueOnce({ ok: true, data: { offerings: [catalogSnapshot[0]] } });
  for (const profile of ["seconds", { stale: 30, revalidate: 30, expire: 60 }, "minutes"]) {
    await getCatalog();
    expect(cacheLife).toHaveBeenLastCalledWith(profile);
  }
});

it("falls back to the synced snapshot when the live catalog is unavailable", async () => {
  engineRequest.mockResolvedValueOnce({ ok: false });

  const catalog = await getCatalog();

  expect(catalog.offerings.length).toBeGreaterThan(0);
  expect(catalog.models.length).toBe(catalog.offerings.length);
  expect(catalog.models.some((model) => model.slug === "seedance-2-6")).toBe(true);
});
