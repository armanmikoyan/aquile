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
    task: "text_to_video",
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

it.each(["image_to_video", "first_last_frame", "reference_image"])(
  "opens old %s links in Generate Video with a compatible model",
  (task) => {
    const model = video[0]!;
    const textOnly = {
      ...model,
      capabilities: { ...model.capabilities, tasks: model.capabilities.tasks.filter((t) => t === "text_to_video") },
    };
    expect(
      resolveStudioSelection("video", [textOnly, video[1]!], new URLSearchParams({ task, model: textOnly.slug })),
    ).toMatchObject({ task: "text_to_video", modelId: video[1]!.id });
  },
);
