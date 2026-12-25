// @vitest-environment node
import { expect, it } from "vitest";
import { modelsForMode } from "@/lib/catalog/options";
import { testModels } from "@/test/fixtures/catalog";
import { resolveStudioSelection } from "./studio-selection";

const video = modelsForMode(testModels, "video");
it("resolves the requested model, task and price inputs before mounting Studio", () => {
  const query = new URLSearchParams("model=seedance&task=image_to_video&resolution=1080p&prompt=A+wave");
  expect(resolveStudioSelection("video", video, query)).toMatchObject({
    slug: "seedance",
    task: "image_to_video",
    resolution: "1080p",
    audio: false,
    prompt: "A wave",
    duration: 5,
  });
});
it("discards invalid selections and uses a supported duration", () => {
  const model = video[0]!;
  const short = { ...model, capabilities: { ...model.capabilities, durationsSeconds: [4, 8] } };
  expect(
    resolveStudioSelection("video", [short], new URLSearchParams("model=missing&task=text_to_music&resolution=8K")),
  ).toMatchObject({ slug: model.slug, task: "text_to_video", resolution: null, duration: 4 });
});
