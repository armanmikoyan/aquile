// @vitest-environment node
import { vi } from "vitest";
import { SITE_ENTRIES, publicAssets } from "@aquile/site-content";
import { resolveMediaItem } from "@/lib/site/utils";
import { studioModels } from "@/lib/catalog/snapshot";
import { rebuildHref } from "../media-viewer/recreate";
vi.mock("server-only", () => ({}));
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
    task: "text_to_video",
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
  expect(
    recreateSelection("video", modelsForMode(studioModels, "video"), new URLSearchParams(), undefined, {
      id: "clip",
      kind: "video",
      aspectRatio: null,
      width: null,
      height: null,
      durationMs: null,
    }),
  ).toMatchObject({
    task: "character_swap",
    inputs: [{ assetId: "clip", role: "source_video" }],
  });
});

it("uses numbered frames only for videos with a reference", () => {
  const assets = publicAssets("assets.test");
  const videoModels = modelsForMode(studioModels, "video");
  for (const seed of SITE_ENTRIES.explore!.items.filter((item) => item.kind === "video")) {
    const frame = seed.openingAssetId ? assets[seed.openingAssetId] : undefined;
    if (seed.openingAssetId) expect(frame?.kind).toBe("image");
    const item = resolveMediaItem(seed, assets)!;
    expect(item.prompt.includes("@Image 1")).toBe(Boolean(item.referenceThumbnail));
    if (!frame) expect(item.referenceThumbnail).toBeUndefined();
    expect(item.prompt).not.toContain("opening frame");
    if (!item.referenceThumbnail || !frame) continue;
    const query = new URLSearchParams({
      recreate: "example",
      source: seed.assetId,
      prompt: item.prompt,
      model: item.model,
    });
    const draft = recreateSelection("video", videoModels, query, undefined, undefined, frame);
    expect(draft).toMatchObject({
      prompt: item.prompt,
      inputs: [{ assetId: frame.id, role: "first_frame" }],
      task: "text_to_video",
    });
    const original = videoModels.find(
      (m) => m.displayName === item.model && m.capabilities.tasks.includes("image_to_video"),
    );
    if (original) expect(draft?.modelId).toBe(original.id);
    else if (item.model) expect(draft?.warning).toBeTruthy();
  }
});

it("restores each Explore example with its source and a matching prompt reference", () => {
  const assets = publicAssets("assets.test");
  for (const seed of SITE_ENTRIES.explore!.items) {
    const item = resolveMediaItem(seed, assets)!;
    const mode = item.kind;
    const query = new URL(rebuildHref(item, seed.prompt ?? ""), "https://example.test").searchParams;
    expect(query.get("source")).toBe(seed.assetId);
    const draft = recreateSelection(mode, modelsForMode(studioModels, mode), query, undefined, assets[seed.assetId]);
    expect(draft, seed.assetId).toMatchObject({
      warning: null,
      inputs: [{ assetId: seed.assetId }],
      sceneId: seed.assetId,
      task: mode === "video" ? "character_swap" : "image_to_image",
      prompt: expect.stringContaining(
        mode === "video" ? "@Video 1 with the character from @Image 1" : "@Image 1 with the character from @Image 2",
      ),
    });
    expect(JSON.stringify(draft)).not.toContain("assets.test");
  }
});

it("recreates a character edit with the original clip, images and numbered mentions", () => {
  const editors = modelsForMode(studioModels, "video");
  const model = editors.find((m) => m.slug === "seedance-2-6")!;
  const prompt = "Replace the actor in @Video 1 with @Image 1 wearing the coat from @Image 2";
  const inputs = ["video", "image", "image"].map((kind, index) => ({
    kind: kind as "video" | "image",
    assetId: String(index),
    role: index ? "reference_image" : "source_video",
    url: "https://signed.test/temporary",
  }));
  const draft = recreateSelection("video", editors, new URLSearchParams("recreate=edit"), {
    modelId: model.id,
    prompt,
    inputs,
    settings: { ...source.settings, task: "character_swap" },
  });
  expect(draft).toMatchObject({
    prompt,
    task: "character_swap",
    warning: null,
    inputs: inputs.map(({ assetId, role }) => ({ assetId, role })),
  });
});
