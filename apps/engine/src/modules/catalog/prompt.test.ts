import { describe, expect, it } from "vitest";
import { inputSizing, modelRules, promptRules } from "@aquile/contracts/prompt";
import { pinnedModels } from "./manifest";

describe("Studio prompt and sizing rules", () => {
  const reference = [{ role: "reference_image" }];
  const frame = [{ role: "first_frame" }];
  const video = [{ role: "source_video" }];

  it("defines rules for every pinned model", () => {
    expect(Object.keys(modelRules).toSorted()).toEqual(pinnedModels.map((model) => model.slug).toSorted());
  });

  it("allows Seedance references alone but requires instructions for a referenced edit", () => {
    expect(promptRules("seedance-2-6", "reference_image", reference, null).required).toBe(false);
    expect(promptRules("seedance-2-6", "video_to_video", [...video, ...reference], null).error).toBe("Enter a prompt.");
  });

  it("distinguishes a starting frame from a reference", () => {
    expect(promptRules("kling-4-0", "image_to_video", frame, null).required).toBe(false);
    expect(promptRules("kling-4-0", "reference_image", reference, null).required).toBe(true);
    expect(inputSizing("kling-3-0-pro", frame)).toBe("source");
    expect(inputSizing("kling-4-0", frame)).toBe("resolution");
    expect(inputSizing("kling-4-0", reference)).toBe("dimensions");
  });

  it("checks limits after expanding edit mentions", () => {
    const result = promptRules("kling-4-0", "video_to_video", video, "a".repeat(3990) + " @Video 1");
    expect(result.prompt.endsWith("<<<video_1>>>")).toBe(true);
    expect(result.error).toContain("4000");
  });
});
