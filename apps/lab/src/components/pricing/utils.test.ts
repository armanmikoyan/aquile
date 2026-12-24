// @vitest-environment node
import { describe, expect, it } from "vitest";
import { toModelOption } from "@/lib/catalog/utils";
import { testOfferings as offerings } from "@/test/fixtures/catalog";
import { formatUSD, formatUSDRate } from "@/lib/billing/money";
import { buildModelRateRows, modelCapacity, orderModelsForRates, prioritizeModelsByVendor } from "./utils";

const models = offerings.map(toModelOption);
const [motion, seedance, image2] = models;
const audioModels = models.filter((model) => model.capabilities.modes.includes("audio"));

describe("modelCapacity", () => {
  it("counts whole example outputs the amount buys", () => {
    expect(modelCapacity(motion, 50)).toBe(98);
    expect(modelCapacity(image2, 5)).toBe(71);
  });

  it("buys nothing without a model", () => {
    expect(modelCapacity(undefined, 50)).toBe(0);
  });
});

describe("prioritizeModelsByVendor", () => {
  it("shows the best model per vendor first, then the rest of each lineup", () => {
    const seedanceModels = Array.from({ length: 5 }, (_, index) => ({
      ...motion,
      id: `seedance-${index}`,
      slug: `seedance-${index}`,
      vendor: { id: "bytedance", name: "ByteDance", logoUrl: null },
    }));
    const google = { ...image2, id: "nano", slug: "nano", vendor: { id: "google", name: "Google", logoUrl: null } };

    expect(prioritizeModelsByVendor([...seedanceModels, google]).map((model) => model.slug)).toEqual([
      "seedance-0",
      "nano",
      "seedance-1",
      "seedance-2",
      "seedance-3",
      "seedance-4",
    ]);
  });
});

describe("orderModelsForRates", () => {
  it("sorts by the cheapest or priciest resolution rate", () => {
    const expensive = { ...seedance, unitPrice: 0.2 };

    expect(orderModelsForRates([expensive, motion], "video", "price-asc").map((model) => model.slug)).toEqual([
      "aquile-motion-2",
      "seedance",
    ]);
    expect(orderModelsForRates([motion, expensive], "video", "price-desc").map((model) => model.slug)).toEqual([
      "seedance",
      "aquile-motion-2",
    ]);
  });

  it("sorts by vendor name", () => {
    const zeta = { ...motion, slug: "zeta", vendor: { id: "zeta", name: "Zeta", logoUrl: null } };
    const alpha = { ...seedance, slug: "alpha", vendor: { id: "alpha", name: "Alpha", logoUrl: null } };

    expect(orderModelsForRates([zeta, alpha], "video", "vendor").map((model) => model.slug)).toEqual(["alpha", "zeta"]);
  });
});

describe("buildModelRateRows", () => {
  it("caps resolutions at three, highest first", () => {
    const wide = {
      ...motion,
      capabilities: { ...motion.capabilities, resolutions: ["480p", "720p", "1080p", "4K"] },
    };

    expect(buildModelRateRows([wide], "video").map((row) => row.resolution)).toEqual(["4K", "1080p", "720p"]);
  });

  it("orders all rows globally with the price sort", () => {
    expect(buildModelRateRows([motion], "video", "price-asc").map((row) => [row.resolution, row.unitPrice])).toEqual([
      ["720p", 0.085],
      ["1080p", 0.1275],
    ]);
    expect(buildModelRateRows([seedance, motion], "video", "price-asc").map((row) => row.unitPrice)).toEqual([
      0.085, 0.09, 0.1275,
    ]);
    expect(buildModelRateRows([motion, seedance], "video", "price-desc").map((row) => row.unitPrice)).toEqual([
      0.1275, 0.09, 0.085,
    ]);
  });

  it("keeps audio models as one row without expanding formats", () => {
    const rows = buildModelRateRows(audioModels, "audio");

    expect(rows).toHaveLength(audioModels.length);
    expect(rows.every((row) => row.resolution === null)).toBe(true);
    expect(rows[0]).toMatchObject({ unitPrice: audioModels[0]?.unitPrice });
  });
});

describe("formatUSD", () => {
  it("formats whole and fractional amounts", () => {
    expect(formatUSD(10.54)).toBe("$10.54");
    expect(formatUSD(0.6)).toBe("$0.60");
    expect(formatUSD(25)).toBe("$25.00");
    expect(formatUSD(0)).toBe("$0.00");
    expect(formatUSD(0.000001)).toBe("$0.000001");
    expect(formatUSD(-0.003)).toBe("-$0.003");
  });
});

describe("formatUSDRate", () => {
  it("keeps three decimals only when the rate needs them", () => {
    expect(formatUSDRate(0.085)).toBe("$0.085");
    expect(formatUSDRate(0.072)).toBe("$0.072");
    expect(formatUSDRate(0.1)).toBe("$0.10");
    expect(formatUSDRate(0.000123)).toBe("$0.000123");
  });
});
