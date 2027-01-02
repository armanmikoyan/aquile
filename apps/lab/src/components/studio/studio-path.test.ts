// @vitest-environment node
import { expect, it } from "vitest";
import { GENERATION_MODES, STUDIO_TASKS } from "./constants";
import { studioPath, taskFromPath } from "./studio-path";

it.each(GENERATION_MODES)("round-trips every %s feature and preset", (mode) => {
  for (const { task } of STUDIO_TASKS[mode]) {
    const url = new URL(studioPath(mode, task), "https://aquile.ai");
    expect(url.pathname).toMatch(/^\/studio\/[a-z]+\/[a-z-]+$/);
    expect(taskFromPath(mode, url.pathname, url.searchParams.get("preset"))).toBe(task);
  }
});
it("resolves presets only under the matching feature", () => {
  expect(studioPath("video", "lip_sync")).toBe("/studio/video/edit?preset=lip-sync");
  expect(taskFromPath("video", "/studio/video/edit")).toBe("video_to_video");
  expect(taskFromPath("video", "/studio/video/edit", "lip-sync")).toBe("lip_sync");
  expect(taskFromPath("video", "/studio/video/generate", "lip-sync")).toBe("text_to_video");
  expect(taskFromPath("image", "/studio/image/edit", "lip-sync")).toBe("image_to_image");
});
