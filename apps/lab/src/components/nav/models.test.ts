import { describe, expect, it } from "vitest";
import { testOfferings } from "@/test/fixtures";
import { menuModelsFromOfferings } from "./models";

describe("menuModelsFromOfferings", () => {
  it("lists the offered models for a menu's mode in catalog order", () => {
    expect(menuModelsFromOfferings(testOfferings, "video").map((model) => model.slug)).toEqual([
      "chronolab-motion-2",
      "seedance",
    ]);
    expect(menuModelsFromOfferings(testOfferings, "image").map((model) => model.slug)).toEqual([
      "chronolab-image-2",
      "chronolab-image-pro",
    ]);
  });

  it("maps the offering onto the mega menu model shape", () => {
    const [motion] = menuModelsFromOfferings(testOfferings, "video");

    expect(motion).toEqual({
      name: "Chronolab Motion 2",
      slug: "chronolab-motion-2",
      vendor: "Chronolab",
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
