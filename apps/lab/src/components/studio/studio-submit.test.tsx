import { useEffect, useState } from "react";
import { Provider, useSetAtom } from "jotai";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/ui/tooltip";
import { testMediaItems, testModels } from "@/test/fixtures";
import type { MediaItem } from "@/components/media-card/types";
import { PromptComposer } from "@/components/prompt-composer";
import { routerMock } from "~/vitest.setup";
import { Studio } from ".";
import { attachmentAtom } from "./state";
import type { EngineAssetView, EngineGeneration, EngineGenerationView, GenerationMode, GenerationTask } from "./types";

const submitGenerationMock = vi.hoisted(() => vi.fn());
const getActiveGenerationsMock = vi.hoisted(() => vi.fn());
const getGenerationsMock = vi.hoisted(() => vi.fn());
const getGenerationMock = vi.hoisted(() => vi.fn());
const uploadAssetFileMock = vi.hoisted(() => vi.fn());
const loadMediaPageMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => ({ signedIn: true }));

const OriginalObserver = globalThis.IntersectionObserver;

class InViewObserver {
  constructor(callback: IntersectionObserverCallback) {
    callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }

  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({
    user: authMock.signedIn ? { id: "user-1", email: "test@example.com" } : null,
    loading: false,
  }),
  useLoginHref: () => "/login",
}));

vi.mock("./actions", () => ({
  submitGeneration: submitGenerationMock,
  getActiveGenerations: getActiveGenerationsMock,
  getGenerations: getGenerationsMock,
  getGeneration: getGenerationMock,
  deleteGeneration: vi.fn(),
  revalidateUserMedia: vi.fn(),
}));
vi.mock("@/components/assets/upload", () => ({ uploadAssetFile: uploadAssetFileMock }));
vi.mock("@/lib/media/actions", () => ({ loadMediaPage: loadMediaPageMock }));

const GENERATE: Record<GenerationMode, RegExp> = {
  video: /^Generate video/,
  image: /^Generate image/,
  audio: /^Generate audio/,
};

const generation: EngineGeneration = {
  id: "99999999-9999-4999-8999-999999999999",
  status: "queued",
  priceMicros: 430_000,
  currency: "USD",
  outputAssetId: null,
  failureCode: null,
  createdAt: "2026-11-26T09:00:00.000Z",
  completedAt: null,
};

const outputAsset: EngineAssetView = {
  id: "asset-1",
  kind: "image",
  origin: "generated",
  contentType: "image/png",
  sizeBytes: 1024,
  width: 1024,
  height: 1024,
  durationMs: null,
  aspectRatio: "1:1",
  createdAt: generation.createdAt,
  url: "https://example.com/output.png",
  urlExpiresAt: null,
  status: "ready",
};

const generationView: EngineGenerationView = {
  ...generation,
  status: "succeeded",
  prompt: "a lighthouse",
  modelId: testModels[0]?.id ?? "model",
  settings: {
    mode: "video",
    resolution: "720p",
    aspectRatio: "16:9",
    durationSeconds: 5,
    audio: false,
    task: "text_to_video",
  },
  inputs: [],
  output: outputAsset,
};

function AttachmentSeed({ name }: { name: string }) {
  const setAttachment = useSetAtom(attachmentAtom);

  useEffect(() => {
    setAttachment(name);
  }, [name, setAttachment]);

  return null;
}

function TransitionHarness({ mode }: { mode: GenerationMode }) {
  const [inStudio, setInStudio] = useState(false);

  useEffect(() => {
    routerMock.push.mockImplementation(() => setInStudio(true));
  }, []);

  if (inStudio) {
    return (
      <Studio
        initialMode={mode}
        models={testModels}
        takes={testMediaItems.slice(0, 4)}
        assets={testMediaItems}
        balance={10.54}
      />
    );
  }

  return <PromptComposer models={testModels} />;
}

function renderStudio(
  mode: GenerationMode = "video",
  assets = testMediaItems,
  models = testModels,
  balance = 10.54,
  attachment?: string,
  favorites: MediaItem[] = [],
  presets: MediaItem[] = [],
) {
  return render(
    <Provider>
      {attachment ? <AttachmentSeed name={attachment} /> : null}
      <TooltipProvider>
        <Studio
          initialMode={mode}
          models={models}
          takes={testMediaItems.slice(0, 4)}
          assets={assets}
          favorites={favorites}
          presets={presets}
          balance={balance}
        />
      </TooltipProvider>
    </Provider>,
  );
}

async function generate(mode: GenerationMode = "video", text = "a lighthouse") {
  await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), text);
  await userEvent.click(screen.getByRole("button", { name: GENERATE[mode] }));
}

describe("studio generation submit", () => {
  beforeEach(() => {
    authMock.signedIn = true;
    window.sessionStorage.clear();
    submitGenerationMock.mockReset();
    getActiveGenerationsMock.mockReset();
    getGenerationsMock.mockReset();
    getGenerationMock.mockReset();
    uploadAssetFileMock.mockReset();
    loadMediaPageMock.mockReset();
    getActiveGenerationsMock.mockResolvedValue({ ok: false, status: 404, message: "not found" });
    getGenerationMock.mockResolvedValue({ ok: false, status: 404, message: "not found" });
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
  });

  it("submits the prompt and shows the accepted state", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio();
    await generate();

    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /My generations/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: "a lighthouse",
        idempotencyKey: expect.any(String),
        inputs: [],
        settings: expect.objectContaining({ task: "text_to_video" }),
      }),
    );
  });

  it("restores renders after a reload", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    const { unmount } = renderStudio();
    await generate();
    await screen.findByText("Rendering your video…");
    unmount();

    renderStudio();

    const generationsTab = screen.getByRole("tab", { name: /My generations/ });
    expect(generationsTab).toHaveAttribute("aria-selected", "false");
    expect(screen.queryByText("Rendering your video…")).not.toBeInTheDocument();

    await userEvent.click(generationsTab);
    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
  });

  it("redirects a signed-out visitor before checking the balance", async () => {
    authMock.signedIn = false;

    renderStudio("video", testMediaItems, testModels, 0);
    await generate();

    expect(routerMock.push).toHaveBeenCalledWith("/login");
    expect(submitGenerationMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/Not enough balance/)).not.toBeInTheDocument();
  });

  it("moves a queued render to ready when polling completes", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getActiveGenerationsMock.mockResolvedValue({ ok: true, generations: [generationView] });

    renderStudio();
    await generate();

    expect(await screen.findByRole("link", { name: "Download" })).toBeInTheDocument();
    expect(getActiveGenerationsMock).toHaveBeenCalledWith();
  });

  it("reads a finished render after the active filter drops it", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getActiveGenerationsMock.mockResolvedValue({ ok: true, generations: [] });
    getGenerationMock.mockResolvedValue({ ok: true, generation: generationView });

    renderStudio();
    await generate();

    expect(await screen.findByRole("link", { name: "Download" })).toBeInTheDocument();
    expect(getGenerationMock).toHaveBeenCalledWith(generation.id);
  });

  it("does not repoll immediately when a queued render has not changed", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getActiveGenerationsMock.mockResolvedValue({
      ok: true,
      generations: [{ ...generationView, status: "queued", output: null, failureCode: null }],
    });

    renderStudio();
    await generate();

    await waitFor(() => expect(getActiveGenerationsMock).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(getActiveGenerationsMock).toHaveBeenCalledTimes(1);
  });

  it("waits to poll while the document is hidden", async () => {
    const original = Object.getOwnPropertyDescriptor(document, "visibilityState");

    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getActiveGenerationsMock.mockResolvedValue({ ok: true, generations: [generationView] });

    try {
      renderStudio();
      await generate();
      await screen.findByText("Rendering your video…");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(getActiveGenerationsMock).not.toHaveBeenCalled();

      Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
      document.dispatchEvent(new Event("visibilitychange"));

      await waitFor(() => expect(getActiveGenerationsMock).toHaveBeenCalled());
    } finally {
      if (original) Object.defineProperty(document, "visibilityState", original);
      else Reflect.deleteProperty(document, "visibilityState");
    }
  });

  it("shows a failed render and reuses its settings", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getActiveGenerationsMock.mockResolvedValue({
      ok: true,
      generations: [{ ...generationView, status: "failed", output: null, failureCode: "MODEL_ERROR" }],
    });

    renderStudio();
    await generate();

    expect(await screen.findByText("This render didn't finish")).toBeInTheDocument();
    expect(screen.getByText("MODEL_ERROR")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reuse settings" }));

    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("a lighthouse");
    expect(screen.getByRole("tab", { name: /How it works/ })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps multiple renders in the rail and switches between them", async () => {
    submitGenerationMock
      .mockResolvedValueOnce({
        ok: true,
        generation: { ...generation, id: "11111111-1111-4111-8111-111111111111" },
      })
      .mockResolvedValueOnce({
        ok: true,
        generation: { ...generation, id: "22222222-2222-4222-8222-222222222222" },
      });

    renderStudio();
    await generate();
    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "second");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(await screen.findByRole("button", { name: "a lighthouse" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "second" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "a lighthouse" }));

    expect(screen.getByRole("button", { name: "a lighthouse" })).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the prompt when the request fails unexpectedly", async () => {
    submitGenerationMock.mockRejectedValue(new Error("Network down"));

    renderStudio();
    await generate();

    expect(await screen.findByText("Network down")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("a lighthouse");
  });

  it("clears the prompt and references after the generation is accepted", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio();
    await generate();

    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    expect(prompt).toHaveValue("");
    expect(prompt).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("carries the home prompt into the studio", async () => {
    render(
      <Provider>
        <TooltipProvider>
          <TransitionHarness mode="video" />
        </TooltipProvider>
      </Provider>,
    );

    await userEvent.type(screen.getByRole("textbox", { name: "Describe your generation" }), "a lighthouse");
    await userEvent.click(screen.getByRole("button", { name: "Start generation" }));

    expect(await screen.findByRole("textbox", { name: "Prompt" })).toHaveValue("a lighthouse");
    expect(routerMock.push).toHaveBeenCalledWith("/create/video");
  });

  it("attaches a matching home reference on load", async () => {
    renderStudio("video", testMediaItems, testModels, 10.54, "Image Frame 02.png");

    await waitFor(() => expect(screen.getByText("Reference images")).toBeInTheDocument());
    expect(screen.getByText("1/9")).toBeInTheDocument();
  });

  it("shows how many references a slot takes and closes the picker when full", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));

    expect(screen.getByText("0/9")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    expect(screen.getByRole("region", { name: /Reference/ })).toHaveTextContent("Choose up to 9 from your assets.");
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));

    expect(screen.getByText("1/9")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Reference/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("region", { name: /Reference/ })).not.toBeInTheDocument();
  });

  it("closes the picker from the same add button or an outside click", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));

    const add = screen.getAllByRole("button", { name: /Add reference/ })[0];

    await userEvent.click(add);
    expect(screen.getByRole("region", { name: /Reference/ })).toBeInTheDocument();

    await userEvent.click(add);
    expect(screen.queryByRole("region", { name: /Reference/ })).not.toBeInTheDocument();

    await userEvent.click(add);
    expect(screen.getByRole("region", { name: /Reference/ })).toBeInTheDocument();

    await userEvent.click(document.body);
    expect(screen.queryByRole("region", { name: /Reference/ })).not.toBeInTheDocument();
  });

  it("keeps the add button visible but disabled when a slot is full", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));

    const add = screen.getByRole("button", { name: "Add reference: Motion video" });
    await userEvent.click(add);
    await userEvent.click(screen.getByRole("button", { name: "Motion Clip 01" }));

    expect(screen.getByRole("button", { name: "Add reference: Motion video" })).toBeDisabled();
  });

  it("filters references by source and search", async () => {
    const assets = testMediaItems.map((asset, index) => ({
      ...asset,
      origin: index < 7 ? ("generated" as const) : ("uploaded" as const),
    }));

    renderStudio("video", assets);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await userEvent.click(screen.getByRole("button", { name: /^Generated/ }));
    expect(screen.getByRole("button", { name: "Image Frame 02" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image Frame 08" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^All/ }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Search assets" }), "frame 10");
    expect(screen.getByRole("button", { name: "Image Frame 10" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image Frame 02" })).not.toBeInTheDocument();
  });

  it("does not reload an asset when switching picker sources", async () => {
    const assets = testMediaItems.map((asset, index) => ({
      ...asset,
      origin: index < 7 ? ("generated" as const) : ("uploaded" as const),
    }));

    renderStudio("video", assets);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    const tile = screen.getByRole("button", { name: "Image Frame 02" });
    expect(tile.querySelector("[data-media-skeleton]")).not.toBeNull();
    fireEvent.load(tile.querySelector("img")!);
    await waitFor(() => expect(tile.querySelector("[data-media-skeleton]")).toBeNull());

    await userEvent.click(screen.getByRole("button", { name: /^Uploaded/ }));
    expect(screen.queryByRole("button", { name: "Image Frame 02" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Generated/ }));
    expect(screen.getByRole("button", { name: "Image Frame 02" }).querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("keeps an asset loaded after closing and reopening the picker", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));

    const add = screen.getAllByRole("button", { name: /Add reference/ })[0];
    await userEvent.click(add);

    const tile = screen.getByRole("button", { name: "Image Frame 02" });
    fireEvent.load(tile.querySelector("img")!);
    await waitFor(() => expect(tile.querySelector("[data-media-skeleton]")).toBeNull());

    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await userEvent.click(add);

    expect(screen.getByRole("button", { name: "Image Frame 02" }).querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("plays video assets while hovered", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Motion video" }));

    const tile = screen.getByRole("button", { name: "Motion Clip 01" });
    expect(tile.querySelector("video")).toBeNull();

    fireEvent.pointerEnter(tile);
    const video = tile.querySelector("video");
    expect(video).toHaveAttribute("src", testMediaItems[0]?.src);
    expect(video).toHaveAttribute("autoplay");
    expect(video).toHaveAttribute("loop");
    expect(video?.muted).toBe(true);

    fireEvent.pointerLeave(tile);
    expect(tile.querySelector("video")).toBeNull();
  });

  it("picks a reference from favorites", async () => {
    renderStudio("video", testMediaItems, testModels, 10.54, undefined, [testMediaItems[1]!]);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await userEvent.click(screen.getByRole("button", { name: "Favorites" }));

    expect(screen.getByRole("button", { name: "Image Frame 02" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image Frame 04" })).not.toBeInTheDocument();
  });

  it("loads more picker assets when the grid reaches the end", async () => {
    const older = testMediaItems.slice(10);
    loadMediaPageMock.mockResolvedValue({ ok: true, items: older, favoriteIds: [], nextCursor: null });
    globalThis.IntersectionObserver = InViewObserver as never;

    render(
      <Provider>
        <TooltipProvider>
          <Studio
            initialMode="video"
            models={testModels}
            assets={testMediaItems.slice(0, 6)}
            initialAssetsCursor="cursor-1"
          />
        </TooltipProvider>
      </Provider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Motion video" }));

    expect(await screen.findByRole("button", { name: "Motion Clip 11" })).toBeInTheDocument();
    expect(loadMediaPageMock).toHaveBeenCalledWith({ cursor: "cursor-1" });
  });

  it("picks a system preset from the Viral tab", async () => {
    const preset = {
      ...testMediaItems[2]!,
      id: "10000000-0000-4000-8000-000000000011",
      title: "Viral Preset",
      kind: "image" as const,
    };

    renderStudio("video", [], testModels, 10.54, undefined, [], [preset]);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Viral" }));

    const choose = screen.getByRole("button", { name: "Viral Preset" });
    await userEvent.click(choose);

    expect(choose).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Remove Viral Preset" })).toBeInTheDocument();
  });

  it("includes system presets in the All source", async () => {
    const preset = {
      ...testMediaItems[2]!,
      id: "10000000-0000-4000-8000-000000000012",
      title: "All Preset",
      kind: "image" as const,
    };

    renderStudio("video", [], testModels, 10.54, undefined, [], [preset]);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    expect(screen.getByRole("button", { name: "All Preset" })).toBeInTheDocument();
  });

  it("offers upload and explore when favorites are empty", async () => {
    renderStudio("video", testMediaItems, testModels, 10.54, undefined, []);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await userEvent.click(screen.getByRole("button", { name: "Favorites" }));

    expect(screen.getByText("No favorites yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore assets" })).toHaveAttribute("href", "/explore");
  });

  it("uploads from an empty picker and shows the new asset", async () => {
    const uploaded = {
      ...testMediaItems[0]!,
      id: "uploaded-1",
      title: "Image Upload",
      kind: "image" as const,
      origin: "uploaded" as const,
    };
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });

    renderStudio("video", [], testModels, 10.54);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Uploaded" }));

    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
    expect(screen.getByText("No image uploads yet")).toBeInTheDocument();
    expect(screen.getByText("Upload an image file to use it as a reference.")).toBeInTheDocument();

    const input = document.querySelector('[data-studio-picker] input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute("accept", "image/png,image/jpeg,image/webp");
    fireEvent.change(input, { target: { files: [new File(["image"], "frame.png", { type: "image/png" })] } });

    await waitFor(() => expect(uploadAssetFileMock).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Image Upload" })).toBeInTheDocument();
  });

  it("shows every asset again when a filter hides them all", async () => {
    const uploads = testMediaItems.map((asset) => ({ ...asset, origin: "uploaded" as const }));

    renderStudio("video", uploads);
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await userEvent.click(screen.getByRole("button", { name: /^Generated/ }));
    expect(screen.getByText("No assets match this filter.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show all assets" }));
    expect(screen.getByRole("button", { name: "Image Frame 02" })).toBeInTheDocument();
  });

  it("removes inputs and tasks the selected model cannot run", async () => {
    const fullTasks: GenerationTask[] = ["text_to_video", "reference_image"];
    const basicTasks: GenerationTask[] = ["text_to_video"];
    const models = testModels
      .filter((model) => model.capabilities.modes.includes("video"))
      .map((model, index) => ({
        ...model,
        displayName: index === 0 ? "Full Model" : "Basic Model",
        capabilities: {
          ...model.capabilities,
          tasks: index === 0 ? fullTasks : basicTasks,
        },
      }));

    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio("video", testMediaItems, models);
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByText("Reference images")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Full Model" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: /Basic Model/ }));

    expect(screen.queryByText("Reference images")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Video" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Motion Control" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reference Image" })).toBeInTheDocument();

    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "a lighthouse");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [],
        settings: expect.objectContaining({ task: "text_to_video" }),
      }),
    );
  });

  it("submits Motion Control with its motion clip and character image", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));

    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Motion Clip 01" }));

    await userEvent.click(screen.getByRole("button", { name: "Add reference: Character image" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));

    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: expect.objectContaining({ task: "motion_control" }),
        inputs: [
          { assetId: "01", role: "reference_video" },
          { assetId: "02", role: "reference_image" },
        ],
      }),
    );
  });

  it("marks Motion Control fields until its inputs are present", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).not.toHaveBeenCalled();

    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Motion Clip 01" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Character image" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));

    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).toHaveBeenCalled();
  });

  it("marks the prompt as required instead of submitting", async () => {
    renderStudio();

    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    expect(prompt).toHaveAttribute("aria-invalid", "true");
    expect(prompt.className).not.toContain("border-destructive");
    expect(prompt.closest(".field-shake")).not.toBeNull();
    expect(screen.getByText("Required")).toHaveClass("text-destructive");
    expect(screen.getByRole("status")).toHaveTextContent("Required fields 0/1");
    expect(screen.getByRole("status")).toHaveClass("field-shake");
    expect(submitGenerationMock).not.toHaveBeenCalled();

    await userEvent.type(prompt, "a lighthouse");

    expect(screen.getByRole("textbox", { name: "Prompt" })).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("checks the balance before queuing", async () => {
    renderStudio("video", testMediaItems, testModels, 0);
    await screen.findByText("$0.64");
    await generate();

    expect((await screen.findAllByText("Not enough balance")).length).toBeGreaterThan(0);
    expect(submitGenerationMock).not.toHaveBeenCalled();
  });

  it("hides the balance warning when the new options are affordable", async () => {
    renderStudio("video", testMediaItems, testModels, 0.55);
    await screen.findByText("$0.64");
    await generate();

    expect((await screen.findAllByText("Not enough balance")).length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("button", { name: "Duration: 5s" }));
    screen.getByRole("slider", { name: "Duration" }).focus();
    await userEvent.keyboard("{ArrowLeft}");

    await waitFor(() => expect(screen.queryByText("Not enough balance")).not.toBeInTheDocument());
  });

  it("inserts an @ reference into the prompt", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use @");

    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: /@Image 1/ }));

    expect(prompt).toHaveValue("use @Image 1 ");
    expect(screen.getByText("@Image 1")).toHaveClass("text-brand-secondary");

    await userEvent.hover(screen.getByText("@Image 1"));
    expect(await screen.findByTestId("prompt-reference-preview")).toBeInTheDocument();
  });

  it("plays a video reference when its prompt mention is hovered", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Edit Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Motion Clip 01" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use @");
    await userEvent.click(screen.getByRole("option", { name: /@Video 1/ }));
    await userEvent.hover(screen.getByText("@Video 1"));

    const preview = await screen.findByTestId("prompt-reference-preview");
    const video = preview.querySelector("video");

    expect(video).toHaveAttribute("src", "https://r2.test/videos/01/preview.mp4");
    expect(video).toHaveAttribute("autoplay");
  });

  it("clears a prompt reference when its asset is removed", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use @");
    await userEvent.click(screen.getByRole("option", { name: /@Image 1/ }));

    await userEvent.click(screen.getByRole("button", { name: "Remove Image Frame 02" }));

    await waitFor(() => expect(prompt).toHaveValue("use"));
  });

  it("renumbers remaining prompt references when an earlier asset is removed", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 08" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use @");
    await userEvent.click(screen.getByRole("option", { name: /@Image 2/ }));

    await userEvent.click(screen.getByRole("button", { name: "Remove Image Frame 02" }));

    await waitFor(() => expect(prompt).toHaveValue("use @Image 1 "));
  });

  it("adds a space before a reference inserted from the chip", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use");
    await userEvent.click(screen.getByRole("button", { name: "@assets" }));
    await userEvent.click(screen.getByRole("option", { name: /@Image 1/ }));

    expect(prompt).toHaveValue("use @Image 1 ");
  });

  it("hides reference controls when the task takes no inputs", () => {
    renderStudio("image");

    const prompt = screen.getByRole("textbox", { name: "Prompt" });

    expect(prompt).toHaveAttribute("placeholder", "Describe the frame, light and lens");
    expect(screen.queryByRole("button", { name: "@assets" })).not.toBeInTheDocument();
  });

  it("says when @ has no attached assets", async () => {
    renderStudio();
    const prompt = screen.getByRole("textbox", { name: "Prompt" });

    await userEvent.type(prompt, "@");

    expect(await screen.findByText("No attached assets yet.")).toBeInTheDocument();
  });

  it("opens @ references from the prompt button and inserts with the keyboard", async () => {
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.click(screen.getByRole("button", { name: "@assets" }));
    await waitFor(() => expect(prompt).toHaveFocus());

    expect(prompt).toHaveValue("@");
    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();

    await userEvent.keyboard("{Enter}");

    expect(prompt).toHaveValue("@Image 1 ");
  });

  it("routes a short balance to top-ups", async () => {
    submitGenerationMock.mockResolvedValue({ ok: false, status: 402, message: "Insufficient funds." });

    renderStudio("video", testMediaItems, testModels, 0.4);
    await generate();

    expect((await screen.findAllByText("Not enough balance")).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Add credits" })).toHaveAttribute("href", "/pricing");
    expect(
      screen.getAllByText("Your balance is too low for this generation. Top up and try again.").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: /My generations/ })).not.toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("redirects when the engine session has expired", async () => {
    submitGenerationMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized." });

    renderStudio();
    await generate();

    await waitFor(() => expect(routerMock.push).toHaveBeenCalledWith("/login"));
    expect(screen.queryByText("Sign in to generate")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the engine's rejection and retries with a fresh key", async () => {
    submitGenerationMock.mockResolvedValue({ ok: false, status: 400, message: "Invalid settings." });

    renderStudio();
    await generate();
    expect(await screen.findByText("Invalid settings.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    submitGenerationMock.mockResolvedValueOnce({ ok: true, generation });
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("submits audio without a duration when the model has none", async () => {
    const base = testModels.find((model) => model.capabilities.modes.includes("audio"))!;
    const models = [
      {
        ...base,
        capabilities: { ...base.capabilities, resolutions: ["MP3"], durationsSeconds: [] },
      },
    ];
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio("audio", testMediaItems, models);
    await generate("audio");

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: expect.objectContaining({
          mode: "audio",
          resolution: "MP3",
          durationSeconds: null,
          task: "text_to_speech",
        }),
      }),
    );
  });

  it("submits audio transforms with an attached audio asset", async () => {
    const audio = { ...testMediaItems[1]!, id: "audio-1", kind: "audio" as const, title: "Voiceover" };
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio("audio", [audio]);
    await userEvent.click(screen.getByRole("button", { name: "Voice Change" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(await screen.findByRole("button", { name: "Voiceover" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "warmer tone");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.audio }));

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: expect.objectContaining({ mode: "audio", task: "voice_change" }),
        inputs: [{ assetId: "audio-1", role: "reference_audio" }],
      }),
    );
  });

  it("stops loading assets when the next page fails", async () => {
    loadMediaPageMock.mockResolvedValue({ ok: false, status: 500, message: "Nope." });
    globalThis.IntersectionObserver = InViewObserver as never;

    render(
      <Provider>
        <TooltipProvider>
          <Studio
            initialMode="video"
            models={testModels}
            assets={testMediaItems.slice(0, 6)}
            initialAssetsCursor="cursor-1"
          />
        </TooltipProvider>
      </Provider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Motion video" }));

    await waitFor(() => expect(loadMediaPageMock).toHaveBeenCalledWith({ cursor: "cursor-1" }));
    expect(screen.queryByRole("button", { name: "Motion Clip 11" })).not.toBeInTheDocument();
  });

  it("stops loading assets when the next page throws", async () => {
    loadMediaPageMock.mockRejectedValue(new Error("network"));
    globalThis.IntersectionObserver = InViewObserver as never;

    render(
      <Provider>
        <TooltipProvider>
          <Studio
            initialMode="video"
            models={testModels}
            assets={testMediaItems.slice(0, 6)}
            initialAssetsCursor="cursor-1"
          />
        </TooltipProvider>
      </Provider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Create Video" }));
    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Motion video" }));

    await waitFor(() => expect(loadMediaPageMock).toHaveBeenCalledWith({ cursor: "cursor-1" }));
    expect(screen.queryByRole("button", { name: "Motion Clip 11" })).not.toBeInTheDocument();
  });

  it("submits audio generations with audio settings", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio("audio");
    await generate("audio");

    expect(await screen.findByText(/Rendering your audio/)).toBeInTheDocument();
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: "a lighthouse",
        settings: expect.objectContaining({
          mode: "audio",
          resolution: "MP3",
          aspectRatio: "1:1",
          durationSeconds: 5,
          task: "text_to_speech",
        }),
      }),
    );
  });
});
