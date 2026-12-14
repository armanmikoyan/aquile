import { describe, expect, it } from "vitest";
import { testOfferings } from "@/test/fixtures";
import { menuModelsFromOfferings } from "./models";

describe("menuModelsFromOfferings", () => {
  it("lists the offered models for a menu's mode in catalog order", () => {
    expect(menuModelsFromOfferings(testOfferings, "video").map((model) => model.slug)).toEqual([
      "aquile-motion-2",
      "seedance",
    ]);
    expect(menuModelsFromOfferings(testOfferings, "image").map((model) => model.slug)).toEqual([
      "aquile-image-2",
      "aquile-image-pro",
    ]);
  });

  it("maps the offering onto the mega menu model shape", () => {
    const [motion] = menuModelsFromOfferings(testOfferings, "video");

    expect(motion).toEqual({
      name: "Aquile Motion 2",
      slug: "aquile-motion-2",
      vendor: "Aquile",
      description: "Native audio and longer takes for finished shots.",
    });
    expect(menuModelsFromOfferings(testOfferings, "image")[1].vendor).toBeUndefined();
  });

  it("returns nothing when the offerings are missing or the menu is unknown", () => {
    expect(menuModelsFromOfferings(undefined, "video")).toEqual([]);
    expect(menuModelsFromOfferings([], "video")).toEqual([]);
    expect(menuModelsFromOfferings(testOfferings, "unknown")).toEqual([]);
  });
});
