// @vitest-environment node
import { describe, expect, it } from "vitest";
import { testOfferings } from "@/test/fixtures/catalog";
import { TASK_GUIDES } from "@/components/studio/guides/guide-constants";
import { menuFeaturesFromOfferings, menuMode, menuModelsFromOfferings } from "./models";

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

  it("shows the catalog badge beside a featured model", () => {
    const offerings = testOfferings.map((offering) => ({
      ...offering,
      model: { ...offering.model, slug: "seedance-2-6" },
    }));
    expect(menuModelsFromOfferings(offerings, "video")[0].badge).toBe("Top");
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

describe("menuFeaturesFromOfferings", () => {
  it("mirrors the studio tasks offered for that mode", () => {
    const offerings = testOfferings.map((offering) => ({
      ...offering,
      model: {
        ...offering.model,
        capabilities: {
          ...offering.model.capabilities,
          tasks: [
            "text_to_video" as const,
            "image_to_video" as const,
            "reference_image" as const,
            "first_last_frame" as const,
          ],
        },
      },
    }));

    expect(menuFeaturesFromOfferings(offerings, "video")).toEqual([
      {
        name: "Generate Video",
        preview: "text_to_video",
        description: TASK_GUIDES.text_to_video.body,
        href: "/studio/video/generate?model=aquile-motion-2",
        icon: "film",
      },
    ]);
  });

  it("uses the capabilities advertised by the image models", () => {
    const offerings = testOfferings.map((offering) => ({
      ...offering,
      model: {
        ...offering.model,
        capabilities: {
          ...offering.model.capabilities,
          tasks: ["text_to_image" as const, "image_to_image" as const, "reference_image" as const, "upscale" as const],
        },
      },
    }));

    expect(menuFeaturesFromOfferings(offerings, "image").map((feature) => feature.href)).toEqual([
      "/studio/image/generate?model=aquile-image-2",
      "/studio/image/edit?model=aquile-image-2",
      "/studio/image/upscale?model=aquile-image-2",
    ]);
    expect(menuFeaturesFromOfferings(offerings, "unknown")).toEqual([]);
    expect(menuMode("audio")).toBe("audio");
    expect(menuMode("unknown")).toBeNull();
  });
});

it("links specialized video tools directly to their own presets", () => {
  const offerings = testOfferings.map((offering) => ({
    ...offering,
    model: {
      ...offering.model,
      capabilities: {
        ...offering.model.capabilities,
        tasks: ["video_to_video" as const, "lip_sync" as const, "character_swap" as const, "motion_control" as const],
      },
    },
  }));
  const features = menuFeaturesFromOfferings(offerings, "video");
  expect(features.map((f) => f.href.split("&")[0])).toEqual([
    "/studio/video/generate?preset=motion-control",
    "/studio/video/edit?model=aquile-motion-2",
    "/studio/video/edit?preset=character-swap",
    "/studio/video/edit?preset=lip-sync",
  ]);
});
