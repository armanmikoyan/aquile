// @vitest-environment node
import { describe, expect, it } from "vitest";
import { toModelOption } from "@/lib/catalog/utils";
import { testOfferings as offerings } from "@/test/fixtures/catalog";
import { formatUSD, formatUSDRate } from "@/lib/billing/money";
import { interleaveRows, modelCapacity, rowsFor } from "./utils";

const [motion, seedance, image2, imagePro] = offerings.map(toModelOption);

describe("modelCapacity", () => {
  it("counts whole example outputs the amount buys", () => {
    expect(modelCapacity(motion, 50)).toBe(98);
    expect(modelCapacity(image2, 5)).toBe(71);
  });

  it("buys nothing without a model", () => {
    expect(modelCapacity(undefined, 50)).toBe(0);
  });
});

describe("interleaveRows", () => {
  it("alternates video and image rows, then lists the rest", () => {
    const rows = interleaveRows([motion, seedance], [image2, imagePro]);

    expect(rows.map((row) => `${row.kind}:${row.model.slug}`)).toEqual([
      "video:aquile-motion-2",
      "image:aquile-image-2",
      "video:seedance",
      "image:aquile-image-pro",
    ]);
    expect(interleaveRows([motion, seedance], [image2]).map((row) => row.model.slug)).toEqual([
      "aquile-motion-2",
      "aquile-image-2",
      "seedance",
    ]);
  });

  it("filters rows by kind", () => {
    const rows = interleaveRows([motion], [image2]);

    expect(rowsFor(rows, "image").map((row) => row.kind)).toEqual(["image"]);
    expect(rowsFor(rows, "all")).toHaveLength(2);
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
