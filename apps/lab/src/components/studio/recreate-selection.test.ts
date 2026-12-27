// @vitest-environment node
import { it, expect } from "vitest";
import { modelsForMode } from "@/lib/catalog/options";
import { testModels } from "@/test/fixtures/catalog";
import { recreateSelection } from "./recreate-selection";
import type { EngineGenerationView } from "@/lib/generations/types";

const models = modelsForMode(testModels, "video");
const source = {
  modelId: models[1]!.id,
  prompt: "Go from @Image 1 to @Image 2",
  settings: {
    mode: "video",
    task: "first_last_frame",
    aspectRatio: "9:16",
    durationSeconds: 10,
    audio: false,
    resolution: "1080p",
  },
  inputs: ["first_frame", "last_frame"].map((role) => ({
    role,
    assetId: role + "-id",
    kind: "image" as const,
    url: "https://signed.test/temporary",
  })),
} satisfies Pick<EngineGenerationView, "modelId" | "prompt" | "settings" | "inputs">;
it("restores the model, feature, options and ordered references without signed URLs", () => {
  const draft = recreateSelection("video", models, new URLSearchParams("recreate=id&prompt=wrong"), source);
  expect(draft).toMatchObject({
    modelId: source.modelId,
    task: "first_last_frame",
    prompt: source.prompt,
    aspect: "9:16",
    duration: 10,
    audio: false,
    resolution: "1080p",
    warning: null,
  });
  expect(draft?.inputs).toEqual(source.inputs.map(({ assetId, role }) => ({ assetId, role })));
});
it("reports missing references and unsupported options", () => {
  const draft = recreateSelection("video", models, new URLSearchParams(), {
    ...source,
    settings: { ...source.settings, durationSeconds: 99 },
    inputs: [{ ...source.inputs[0]!, url: null }],
  });
  expect(draft?.inputs).toEqual([]);
  expect(draft?.warning).toBeTruthy();
  expect(draft?.duration).toBe(5);
});
it("restores supported public example fields", () => {
  expect(
    recreateSelection(
      "video",
      models,
      new URLSearchParams("recreate=example&model=Seedance&duration=6&aspect=9:16&prompt=wave"),
    ),
  ).toMatchObject({ slug: "seedance", duration: 6, aspect: "9:16", prompt: "wave", warning: null });
});
it("selects an editing task for a verified upload", () => {
  expect(recreateSelection("video", models, new URLSearchParams(), undefined, "clip")).toMatchObject({
    task: "video_to_video",
    inputs: [{ assetId: "clip", role: "source_video" }],
  });
});
