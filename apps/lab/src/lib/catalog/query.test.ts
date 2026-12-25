// @vitest-environment node
import { expect, it, vi } from "vitest";
import { getCatalog } from "./query";
import { catalogSnapshot, studioModels } from "./snapshot";

const engineRequest = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine", () => ({ engineRequest }));

it("uses the same offline public catalog for menus, pricing and studio", async () => {
  const catalog = await getCatalog();
  expect(engineRequest).not.toHaveBeenCalled();
  expect(catalog.models).toBe(studioModels);
  expect(catalog.offerings).toBe(catalogSnapshot);
  expect(catalog.models.length).toBeGreaterThan(0);
  expect(JSON.stringify(catalog)).not.toMatch(/providerRates|providerCost|providerModelKey|markup/i);
});
