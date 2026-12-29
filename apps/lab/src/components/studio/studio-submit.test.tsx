import { Suspense, useEffect, useState } from "react";
import { createStore, Provider, useSetAtom } from "jotai";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/ui/tooltip";
import { useMobile } from "@/hooks/use-mobile";
import { testMediaItems } from "@/test/fixtures/media";
import { studioModels } from "@/lib/catalog/snapshot";
import { testModels } from "@/test/fixtures/catalog";
import type { MediaItem } from "@/lib/media/types";
import { PromptComposer } from "@/components/studio/prompt-composer";
import { shellChromeAtom, EMPTY_APP_SHELL_CHROME } from "@/components/shell/state";
import { StudioRoute } from "./studio-route";
import { routerMock, setSearchParams } from "@/test/mocks/navigation";
import { getLiveBalance, resetLiveBalance } from "@/lib/billing/balance-store";
import { Studio } from ".";
import { recreateSelection } from "./recreate-selection";
import { attachmentAtom, studioDraftAtom, consentAtom } from "@/lib/generations/draft";
import type { ComposerAttachment } from "@/lib/generations/types";
import type { EngineAssetView, EngineGenerationView } from "@/lib/generations/types";
import { generationToRender } from "./utils";
import type { GenerationMode, GenerationTask } from "@/lib/catalog/types";

const submitGenerationMock = vi.hoisted(() => vi.fn());
const readBalanceMock = vi.hoisted(() => vi.fn());
const getGenerationStatusesMock = vi.hoisted(() => vi.fn());
const getGenerationsMock = vi.hoisted(() => vi.fn());
const uploadAssetFileMock = vi.hoisted(() => vi.fn());
const loadMediaPageMock = vi.hoisted(() => vi.fn());
const loadFavoritePageMock = vi.hoisted(() => vi.fn());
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

vi.mock("./hooks/use-model-availability", () => ({
  useModelAvailability: () => ({ checking: false, unavailable: false }),
}));
vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({
    user: authMock.signedIn ? { id: "user-1", email: "test@example.com" } : null,
    loading: false,
  }),
  useLoginHref: () => "/login",
}));
vi.mock("@/hooks/use-mobile", async (original) => ({
  ...(await original<typeof import("@/hooks/use-mobile")>()),
  useMobile: vi.fn(() => false),
}));

vi.mock("./actions", () => ({
  submitGeneration: submitGenerationMock,
  readStudioBalance: readBalanceMock,
  deleteGeneration: vi.fn(),
  revalidateUserMedia: vi.fn(),
}));
vi.mock("@/components/assets/upload", () => ({ uploadAssetFile: uploadAssetFileMock }));
vi.mock("@/lib/media/client", () => ({
  getGenerationStatuses: getGenerationStatusesMock,
  getGenerations: getGenerationsMock,
  loadMediaPage: loadMediaPageMock,
  loadFavoritePage: loadFavoritePageMock,
}));

const GENERATE: Record<GenerationMode, RegExp> = {
  video: /^Generate video/,
  image: /^Generate image/,
  audio: /^Generate audio/,
};

async function selectTask(label: string) {
  const group = screen.getByRole("group", { name: /Studio$/ });
  await userEvent.click(within(group).getByRole("button"));
  await userEvent.click(await screen.findByRole("menuitemradio", { name: label }));
}

async function chooseSource(label: string) {
  const filters = screen.getByRole("tablist", { name: "Filter by source" });
  const filter = within(filters).getByRole("tab", { name: label });
  await userEvent.click(filter);
  expect(filter).toHaveAttribute("aria-selected", "true");
}

const generation: EngineGenerationView = {
  id: "99999999-9999-4999-8999-999999999999",
  status: "queued",
  priceMicros: 430_000,
  currency: "USD",
  outputAssetId: null,
  failureCode: null,
  createdAt: "2026-11-26T09:00:00.000Z",
  completedAt: null,
  prompt: "a lighthouse",
  modelId: testModels[0]!.id,
  settings: {
    mode: "video",
    resolution: "720p",
    aspectRatio: "16:9",
    durationSeconds: 5,
    audio: false,
    task: "text_to_video",
  },
  inputs: [],
  output: null,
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
  outputAssetId: outputAsset.id,
  output: outputAsset,
};

function AttachmentSeed({ attachment }: { attachment: ComposerAttachment }) {
  const setAttachment = useSetAtom(attachmentAtom);

  useEffect(() => {
    setAttachment(attachment);
  }, [attachment, setAttachment]);

  return null;
}

function TransitionHarness({ mode }: { mode: GenerationMode }) {
  const [inStudio, setInStudio] = useState(false);

  useEffect(() => {
    routerMock.push.mockImplementation((href: string) => {
      setSearchParams(href.split("?")[1] ?? "");
      setInStudio(true);
    });
  }, []);

  if (inStudio) {
    return <Studio initialMode={mode} models={testModels} takes={testMediaItems.slice(0, 4)} assets={testMediaItems} />;
  }

  return <PromptComposer models={testModels} />;
}

function renderStudio(
  mode: GenerationMode = "video",
  assets = testMediaItems,
  models = testModels,
  attachment?: string | ComposerAttachment,
  favorites: MediaItem[] = [],
  presets: MediaItem[] = [],
) {
  return render(
    <Provider>
      {attachment ? (
        <AttachmentSeed attachment={typeof attachment === "string" ? { name: attachment } : attachment} />
      ) : null}
      <TooltipProvider>
        <Studio
          initialMode={mode}
          models={models}
          takes={testMediaItems.slice(0, 4)}
          assets={assets}
          favorites={favorites}
          presets={presets}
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
    vi.mocked(useMobile).mockReturnValue(false);
    window.sessionStorage.clear();
    resetLiveBalance();
    readBalanceMock.mockReset().mockResolvedValue(null);
    submitGenerationMock.mockReset();
    getGenerationStatusesMock.mockReset();
    getGenerationsMock.mockReset();
    uploadAssetFileMock.mockReset();
    loadMediaPageMock.mockReset();
    loadFavoritePageMock.mockReset();
    getGenerationStatusesMock.mockResolvedValue({ ok: false, status: 503, message: "offline" });
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
    setSearchParams("");
    resetLiveBalance();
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
        maxPriceMicros: 637_500,
        inputs: [],
        settings: expect.objectContaining({ task: "text_to_video" }),
      }),
    );
  });

  it("submits only the ratios and durations offered for the resolution and task", async () => {
    const model = testModels[0]!;
    renderStudio("video", testMediaItems, [
      {
        ...model,
        capabilities: {
          ...model.capabilities,
          aspectRatiosByResolution: { "720p": ["16:9"], "1080p": ["9:16"] },
          durationsByTask: { text_to_video: [4, 6, 8] },
        },
      },
    ]);
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    await generate();
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: expect.objectContaining({ resolution: "1080p", aspectRatio: "9:16", durationSeconds: 4 }),
        maxPriceMicros: 510000,
      }),
    );
  });

  it("resumes the server's active jobs on reload without storing private renders", async () => {
    render(
      <Provider>
        <TooltipProvider>
          <Studio
            initialMode="video"
            models={testModels}
            initialGenerations={[generationToRender(generation, "Motion")]}
          />
        </TooltipProvider>
      </Provider>,
    );
    await waitFor(() => expect(getGenerationStatusesMock).toHaveBeenCalledWith([generation.id]));
    expect(window.sessionStorage.length).toBe(0);

    const generationsTab = screen.getByRole("tab", { name: /My generations/ });
    expect(generationsTab).toHaveAttribute("aria-selected", "false");
    expect(screen.queryByText("Rendering your video…")).not.toBeInTheDocument();

    await userEvent.click(generationsTab);
    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove generation" })).not.toBeInTheDocument();
  });

  it("requires a separate character and submits the scene before the character", async () => {
    const store = createStore();
    setSearchParams("recreate=example");
    const scene = testMediaItems[1]!;
    const character = testMediaItems[3]!;
    const draft = recreateSelection(
      "image",
      testModels.filter((model) => model.capabilities.modes.includes("image")),
      new URLSearchParams("recreate=example"),
      undefined,
      { id: scene.id, kind: "image", width: 1024, height: 1024, durationMs: null, aspectRatio: "1:1" },
    );
    expect(draft?.sceneId).toBe(scene.id);
    store.set(
      shellChromeAtom,
      Promise.resolve({
        studio: { ...EMPTY_APP_SHELL_CHROME.studio, models: testModels, presets: [scene, character] },
      }),
    );
    await act(async () => {
      render(
        <Provider store={store}>
          <TooltipProvider>
            <Suspense fallback={null}>
              <StudioRoute
                mode="image"
                initialModels={testModels}
                recreation={draft}
                initialSelection={draft}
                historyPromise={Promise.resolve({ owner: "user-1", history: [], cursor: null })}
              />
            </Suspense>
          </TooltipProvider>
        </Provider>,
      );
    });
    const button = screen.getByRole("button", { name: GENERATE.image });
    await userEvent.click(button);
    expect(submitGenerationMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /Add reference: Your character/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: scene.title })).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: character.title }));
    await userEvent.click(button);
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: draft!.prompt,
        inputs: [
          { assetId: scene.id, role: "reference_image" },
          { assetId: character.id, role: "reference_image" },
        ],
      }),
    );
  });
  it("restores a saved clip into Studio without submitting or carrying consent", async () => {
    const store = createStore();
    store.set(consentAtom, true);
    store.set(shellChromeAtom, Promise.resolve({ studio: { ...EMPTY_APP_SHELL_CHROME.studio, models: testModels } }));
    const q = new URLSearchParams("recreate=clip");
    setSearchParams(q.toString());
    const model = testModels.find((m) => m.slug === "seedance")!;
    const draft = recreateSelection("video", [model], q, {
      modelId: model.id,
      prompt: "A sunset",
      settings: {
        mode: "video",
        task: "image_to_video",
        durationSeconds: 10,
        aspectRatio: "9:16",
        resolution: "1080p",
        audio: false,
      },
      inputs: [{ role: "first_frame", assetId: testMediaItems[1]!.id, kind: "image", url: "https://test/image" }],
    });
    await act(async () => {
      render(
        <Provider store={store}>
          <TooltipProvider>
            <Suspense fallback={null}>
              <StudioRoute
                mode="video"
                initialModels={testModels}
                recreation={draft}
                initialSelection={draft}
                historyPromise={Promise.resolve({ owner: "user-1", history: [], cursor: null })}
              />
            </Suspense>
          </TooltipProvider>
        </Provider>,
      );
    });
    expect(store.get(studioDraftAtom)).toMatchObject({
      prompt: "A sunset",
      modelId: model.id,
      task: "text_to_video",
      duration: 10,
      aspect: "9:16",
      resolution: "1080p",
      audio: false,
      inputs: [{ assetId: testMediaItems[1]!.id, role: "first_frame" }],
      consent: false,
    });
    expect(submitGenerationMock).not.toHaveBeenCalled();
  });
  it("does not display or poll a previously signed-in account's history", async () => {
    const store = createStore();
    store.set(shellChromeAtom, Promise.resolve({ studio: { ...EMPTY_APP_SHELL_CHROME.studio, models: testModels } }));
    await act(async () => {
      render(
        <Provider store={store}>
          <TooltipProvider>
            <Suspense fallback={null}>
              <StudioRoute
                mode="video"
                initialModels={testModels}
                historyPromise={Promise.resolve({ owner: "different", history: [generation], cursor: "private" })}
              />
            </Suspense>
          </TooltipProvider>
        </Provider>,
      );
    });
    await userEvent.click(await screen.findByRole("tab", { name: /My generations/ }));
    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
    expect(getGenerationStatusesMock).not.toHaveBeenCalled();
    expect(getGenerationsMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Reference images" }));
    expect(screen.queryByRole("button", { name: "Image Frame 02" })).not.toBeInTheDocument();
  });

  it("redirects a signed-out visitor before checking the balance", async () => {
    authMock.signedIn = false;

    renderStudio("video", testMediaItems, testModels);
    await generate();

    expect(routerMock.push).toHaveBeenCalledWith("/login");
    expect(submitGenerationMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/Not enough balance/)).not.toBeInTheDocument();
  });

  it("restores an anonymous draft once after a full login navigation", async () => {
    authMock.signedIn = false;
    const guest = renderStudio();
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Duration: 5s" }));
    screen.getByRole("slider", { name: "Duration" }).focus();
    await userEvent.keyboard("{ArrowRight}{Escape}");
    await generate();
    guest.unmount();

    authMock.signedIn = true;
    renderStudio();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("a lighthouse");
    expect(screen.getByRole("button", { name: "Duration: 6s" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add reference: Source video" })).toBeInTheDocument();
    expect(window.sessionStorage.length).toBe(0);
    expect(submitGenerationMock).not.toHaveBeenCalled();
  });

  it("retires missing active IDs and deleted outputs without leaving a spinner", async () => {
    const missing = generationToRender(generation, "Motion");
    const deleted = { ...missing, id: "deleted", generationId: "deleted" };
    getGenerationStatusesMock.mockResolvedValue({
      ok: true,
      generations: [{ ...generationView, id: "deleted", output: null }],
    });
    render(
      <Provider>
        <TooltipProvider>
          <Studio initialMode="video" models={testModels} initialGenerations={[missing, deleted]} />
        </TooltipProvider>
      </Provider>,
    );
    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
    expect(getGenerationStatusesMock).toHaveBeenCalledTimes(1);
  });

  it("moves a queued render to ready when polling completes", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getGenerationStatusesMock.mockResolvedValue({ ok: true, generations: [generationView] });

    renderStudio();
    await generate();

    expect(await screen.findByRole("link", { name: "Download" })).toBeInTheDocument();
    expect(getGenerationStatusesMock).toHaveBeenCalledWith([generation.id]);
  });

  it("does not repoll immediately when a queued render has not changed", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getGenerationStatusesMock.mockResolvedValue({
      ok: true,
      generations: [{ ...generationView, status: "queued", output: null, failureCode: null }],
    });

    renderStudio();
    await generate();

    await waitFor(() => expect(getGenerationStatusesMock).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(getGenerationStatusesMock).toHaveBeenCalledTimes(1);
  });

  it("waits to poll while the document is hidden", async () => {
    const original = Object.getOwnPropertyDescriptor(document, "visibilityState");

    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    getGenerationStatusesMock.mockResolvedValue({ ok: true, generations: [generationView] });

    try {
      renderStudio();
      await generate();
      await screen.findByText("Rendering your video…");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(getGenerationStatusesMock).not.toHaveBeenCalled();

      Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
      document.dispatchEvent(new Event("visibilitychange"));

      await waitFor(() => expect(getGenerationStatusesMock).toHaveBeenCalled());
    } finally {
      if (original) Object.defineProperty(document, "visibilityState", original);
      else Reflect.deleteProperty(document, "visibilityState");
    }
  });

  it("shows a failed render and reuses its settings", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    readBalanceMock.mockResolvedValueOnce(0.5).mockResolvedValueOnce(1);
    getGenerationStatusesMock.mockResolvedValue({
      ok: true,
      generations: [{ ...generationView, status: "failed", output: null, failureCode: "MODEL_ERROR" }],
    });

    renderStudio();
    await generate();

    expect(await screen.findByText("This render didn't finish")).toBeInTheDocument();
    expect(screen.getByText("MODEL_ERROR")).toBeInTheDocument();
    await waitFor(() => expect(getLiveBalance()).toBe(1));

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
        generation: { ...generation, prompt: "second", id: "22222222-2222-4222-8222-222222222222" },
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

  it("retries a lost response with the same key and shows the actual completed replay", async () => {
    submitGenerationMock.mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce({
      ok: true,
      generation: { ...generationView, prompt: "server snapshot" },
    });
    renderStudio();
    await generate();
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(submitGenerationMock.mock.calls[1][0]).toEqual(submitGenerationMock.mock.calls[0][0]);
    expect(await screen.findByRole("button", { name: "server snapshot" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", "/api/media/asset-1?download=1");
    expect(getGenerationStatusesMock).not.toHaveBeenCalled();
  });

  it("rotates the retry key when the payload changes", async () => {
    submitGenerationMock.mockRejectedValue(new Error("Offline"));
    renderStudio();
    await generate();
    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), " at night");
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    const [first, second] = submitGenerationMock.mock.calls;
    expect(first[0].prompt).toBe("a lighthouse");
    expect(second[0].prompt).toBe("a lighthouse at night");
    expect(second[0].idempotencyKey).not.toBe(first[0].idempotencyKey);
  });

  it("leaves a modified draft intact when the preceding submission is accepted", async () => {
    const pending = Promise.withResolvers<{ ok: true; generation: EngineGenerationView }>();
    submitGenerationMock.mockReturnValue(pending.promise);
    renderStudio();
    await generate();
    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, " by the sea");
    await act(async () => pending.resolve({ ok: true, generation }));
    expect(prompt).toHaveValue("a lighthouse by the sea");
    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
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
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(await screen.findByRole("textbox", { name: "Prompt" })).toHaveValue("a lighthouse");
    expect(routerMock.push).toHaveBeenCalledWith("/create/video?model=aquile-motion-2");
  });

  it("carries the chosen model and opens a task that accepts the uploaded clip", async () => {
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: testMediaItems[0] });
    render(
      <Provider>
        <TooltipProvider>
          <TransitionHarness mode="video" />
        </TooltipProvider>
      </Provider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Aquile Motion 2" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    await userEvent.click(within(dialog).getByRole("button", { name: /Seedance/ }));
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["clip"], "clip.mp4", { type: "video/mp4" })] },
    });
    await screen.findByText("clip.mp4");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));
    expect(await screen.findByRole("button", { name: "Remove Motion Clip 01" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seedance" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Video Studio" })).toHaveTextContent("Edit Video");
  });

  it("attaches a matching home reference on load", async () => {
    renderStudio("video", testMediaItems, testModels, "Image Frame 02.png");

    await waitFor(() => expect(screen.getByText("Reference images")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Remove Image Frame 02" })).toBeInTheDocument();
  });

  it("adds an uploaded home reference even when the studio assets have not refreshed", async () => {
    const uploaded = {
      ...testMediaItems[1]!,
      id: "home-upload",
      title: "Home Upload",
      origin: "uploaded" as const,
    };

    renderStudio("video", [], testModels, { name: "frame.png", asset: uploaded });

    await waitFor(() => expect(screen.getByText("Reference images")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Remove Home Upload" })).toBeInTheDocument();
  });

  it("shows how many references a slot takes and closes the picker when full", async () => {
    renderStudio();
    await selectTask("Create Video");

    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    expect(screen.getByRole("region", { name: /Reference/ })).toHaveTextContent(
      "Up to 9 images. Guide the look or subject",
    );
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));

    expect(screen.getByRole("button", { name: "Remove Image Frame 02" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Reference/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("region", { name: /Reference/ })).not.toBeInTheDocument();
  });

  it("closes the picker from the same add button or an outside click", async () => {
    renderStudio();
    await selectTask("Create Video");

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
    await selectTask("Edit Video");

    const add = screen.getByRole("button", { name: "Add reference: Source video" });
    await userEvent.click(add);
    await userEvent.click(screen.getByRole("button", { name: "Motion Clip 01" }));

    expect(screen.getByRole("button", { name: "Add reference: Source video" })).toBeDisabled();
  });

  it("filters references by source without search", async () => {
    const assets = testMediaItems.map((asset, index) => ({
      ...asset,
      origin: index < 7 ? ("generated" as const) : ("uploaded" as const),
    }));

    renderStudio("video", assets);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await chooseSource("Generated");
    expect(screen.getByRole("button", { name: "Image Frame 02" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image Frame 08" })).not.toBeInTheDocument();

    await chooseSource("All");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Image Frame 10" })).toBeInTheDocument();
  });

  it("does not reload an asset when switching picker sources", async () => {
    const assets = testMediaItems.map((asset, index) => ({
      ...asset,
      origin: index < 7 ? ("generated" as const) : ("uploaded" as const),
    }));

    renderStudio("video", assets);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    const tile = screen.getByRole("button", { name: "Image Frame 02" });
    expect(tile.querySelector("[data-media-skeleton]")).not.toBeNull();
    fireEvent.load(tile.querySelector("img")!);
    await waitFor(() => expect(tile.querySelector("[data-media-skeleton]")).toBeNull());

    await chooseSource("Uploaded");
    expect(screen.queryByRole("button", { name: "Image Frame 02" })).not.toBeInTheDocument();

    await chooseSource("Generated");
    expect(screen.getByRole("button", { name: "Image Frame 02" }).querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("keeps an asset loaded after closing and reopening the picker", async () => {
    renderStudio();
    await selectTask("Create Video");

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
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Source video" }));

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
    renderStudio("video", testMediaItems, testModels, undefined, [testMediaItems[1]!]);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await chooseSource("Favorites");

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

    await selectTask("Create Video");
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Source video" }));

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

    renderStudio("video", [], testModels, undefined, [], [preset]);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await chooseSource("Viral");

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

    renderStudio("video", [], testModels, undefined, [], [preset]);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    expect(screen.getByRole("button", { name: "All Preset" })).toBeInTheDocument();
  });

  it("offers upload and explore when favorites are empty", async () => {
    renderStudio("video", testMediaItems, testModels, undefined, []);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await chooseSource("Favorites");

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

    renderStudio("video", [], testModels);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await chooseSource("Uploaded");

    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
    expect(screen.getByText("No image uploads yet")).toBeInTheDocument();
    expect(screen.getByText("Upload an image file.")).toBeInTheDocument();

    const input = document.querySelector('[data-studio-picker] input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute("accept", "image/png,image/jpeg,image/webp");
    fireEvent.change(input, { target: { files: [new File(["image"], "frame.png", { type: "image/png" })] } });

    await waitFor(() => expect(uploadAssetFileMock).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Image Upload" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Image Upload" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByRole("button", { name: "Remove Image Upload" })).toBeInTheDocument();
  });

  it("shows every asset again when a filter hides them all", async () => {
    const uploads = testMediaItems.map((asset) => ({ ...asset, origin: "uploaded" as const }));

    renderStudio("video", uploads);
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);

    await chooseSource("Generated");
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
    expect(screen.getByRole("group", { name: "Video Studio" })).toHaveTextContent("Create Video");
    await userEvent.click(within(screen.getByRole("group", { name: "Video Studio" })).getByRole("button"));
    expect(await screen.findByRole("menuitemradio", { name: "Create Video" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitemradio", { name: "Reference Image" })).toBeNull();
    await userEvent.keyboard("{Escape}");

    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "a lighthouse");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [],
        settings: expect.objectContaining({ task: "text_to_video" }),
      }),
    );
  });

  it("submits one source image for a priced 4× Real-ESRGAN upscale", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    const upscaler = studioModels.find((model) => model.slug === "real-esrgan")!;
    renderStudio("image", testMediaItems, [...testModels, upscaler]);
    await selectTask("Upscale");
    expect(screen.queryByRole("textbox", { name: "Prompt" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Image" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    expect(screen.queryByText("Resolution scale")).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("WebP"));
    await userEvent.click(screen.getByRole("button", { name: /Upscale image/ }));
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        modelId: upscaler.id,
        prompt: "",
        maxPriceMicros: 3000,
        inputs: [{ assetId: "02", role: "reference_image" }],
        settings: expect.objectContaining({
          task: "upscale",
          resolution: "4x",
          aspectRatio: "Original",
          outputFormat: "WEBP",
        }),
      }),
    );
  });
  it("submits Create Video with its attached reference image", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });

    renderStudio();
    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "a lighthouse");

    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: expect.objectContaining({ task: "reference_image" }),
        inputs: [{ assetId: "02", role: "reference_image" }],
      }),
    );
  });

  it("requires the first frame when the ending is selected first and submits in frame order", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    renderStudio();
    await userEvent.click(screen.getByRole("tab", { name: "Frames" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Last frame" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 04" }));
    expect(screen.queryByRole("button", { name: "Add reference: Reference images" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    expect(submitGenerationMock).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Required fields 1/2");
    expect(screen.getByText("Add a first frame")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Add reference: First frame" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveAttribute("aria-required", "false");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [
          { assetId: "02", role: "first_frame" },
          { assetId: "04", role: "last_frame" },
        ],
        settings: expect.objectContaining({ task: "first_last_frame" }),
      }),
    );
  });

  it("allows a prompt alone on Frames even with a saved reference", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Reference images" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await userEvent.click(screen.getByRole("tab", { name: "Frames" }));
    await generate();
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [],
        settings: expect.objectContaining({ task: "text_to_video" }),
      }),
    );
  });

  it("keeps separate selections and submits only the visible input group", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    renderStudio();
    const tab = (name: string) => userEvent.click(screen.getByRole("tab", { name }));
    const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
    await click("Add reference: Reference images");
    await click("Image Frame 02");
    await click("Done");
    await tab("Frames");
    expect(screen.queryByRole("button", { name: "Remove Image Frame 02" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveAttribute("aria-required", "true");
    await click("Add reference: First frame");
    await click("Image Frame 04");
    await tab("References");
    expect(screen.getByRole("button", { name: "Remove Image Frame 02" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Remove Image Frame 04" })).toBeNull();
    await tab("Frames");
    expect(screen.getByRole("button", { name: "Remove Image Frame 04" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [{ assetId: "04", role: "first_frame" }],
        settings: expect.objectContaining({ task: "image_to_video" }),
      }),
    );
  });

  it("restores both Create Video frames after signing in", async () => {
    authMock.signedIn = false;
    const guest = renderStudio();
    await userEvent.click(screen.getByRole("tab", { name: "Frames" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: First frame" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Last frame" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 04" }));
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    guest.unmount();

    authMock.signedIn = true;
    renderStudio();
    expect(screen.getByRole("group", { name: "Video Studio" })).toHaveTextContent("Create Video");
    expect(screen.getByRole("button", { name: "Remove Image Frame 02" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Remove Image Frame 04" })).toBeVisible();
    expect(submitGenerationMock).not.toHaveBeenCalled();
  });

  it("animates a first frame alone in Create Video", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    renderStudio();
    await userEvent.click(screen.getByRole("tab", { name: "Frames" }));
    await userEvent.click(screen.getByRole("button", { name: "Add reference: First frame" }));
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    expect(screen.getByRole("button", { name: "Add reference: Last frame" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveAttribute("aria-required", "false");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    expect(submitGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inputs: [{ assetId: "02", role: "first_frame" }],
        settings: expect.objectContaining({ task: "image_to_video" }),
      }),
    );
  });

  it("marks the prompt as required instead of submitting", async () => {
    renderStudio();

    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    expect(prompt).toHaveAttribute("aria-invalid", "true");
    expect(prompt.className).not.toContain("border-danger");
    expect(prompt.closest(".field-shake")).not.toBeNull();
    expect(screen.getByText("Required")).toHaveClass("text-danger");
    expect(screen.getByRole("status")).toHaveTextContent("Required fields 0/1");
    expect(screen.getByRole("status")).toHaveClass("field-shake");
    expect(submitGenerationMock).not.toHaveBeenCalled();

    await userEvent.type(prompt, "a lighthouse");

    expect(screen.getByRole("textbox", { name: "Prompt" })).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("lets the engine authorize a hold after a top-up even if the page balance is stale", async () => {
    submitGenerationMock.mockResolvedValue({ ok: true, generation });
    readBalanceMock.mockResolvedValue(8.25);
    renderStudio("video", testMediaItems, testModels);
    await screen.findByText("$0.64");
    await generate();

    await waitFor(() => expect(getLiveBalance()).toBe(8.25));
    expect(submitGenerationMock).toHaveBeenCalledOnce();
  });

  it("shows a 402 even when the page balance looks sufficient and permits another attempt", async () => {
    submitGenerationMock
      .mockResolvedValueOnce({ ok: false, status: 402, message: "Short balance." })
      .mockResolvedValueOnce({ ok: true, generation });
    renderStudio();
    await generate();

    expect(await screen.findByRole("alert")).toHaveTextContent("Not enough balance");
    await userEvent.click(screen.getByRole("button", { name: GENERATE.video }));
    expect(await screen.findByText("Rendering your video…")).toBeInTheDocument();
    expect(screen.queryByText("Not enough balance")).not.toBeInTheDocument();
  });

  it("inserts an @ reference into the prompt", async () => {
    renderStudio();
    await selectTask("Create Video");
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

  it("deletes a prompt mention as a unit while keeping the asset attached", async () => {
    renderStudio();
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    const prompt = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Prompt" });
    await userEvent.click(prompt);
    for (const [start, end, key] of [
      [12, 12, "{Backspace}"],
      [4, 4, "{Delete}"],
      [6, 8, "{Backspace}"],
    ] as const) {
      fireEvent.change(prompt, { target: { value: "use @Image 1 here" } });
      prompt.setSelectionRange(start, end);
      await userEvent.keyboard(key);
      expect(prompt).toHaveValue("use here");
      expect(prompt.selectionStart).toBe(4);
    }
    expect(screen.getByRole("button", { name: /Remove.*Image Frame 02/ })).toBeInTheDocument();
  });

  it("plays a video reference when its prompt mention is hovered", async () => {
    renderStudio();
    await selectTask("Edit Video");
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
    await selectTask("Create Video");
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
    await selectTask("Create Video");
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
    await selectTask("Create Video");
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
    await selectTask("Create Video");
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

  it("switches feature lists with tabs in the mobile Studio popover", async () => {
    vi.mocked(useMobile).mockReturnValue(true);
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: /Switch studio/ }));
    const picker = within(await screen.findByRole("dialog", { name: "Switch studio" }));
    expect(picker.getByRole("tab", { name: "Video" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(picker.getByRole("tab", { name: "Image" }));
    expect(picker.getByRole("tab", { name: "Image" })).toHaveAttribute("aria-selected", "true");
    expect(picker.getAllByRole("link")[0]).toHaveAttribute("href", expect.stringMatching(/^\/create\/image\?task=/));
  });

  it("keeps the keyboard closed when opening @ references on mobile", async () => {
    vi.mocked(useMobile).mockReturnValue(true);
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Studio settings" }));
    expect(screen.queryByText("Task")).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await userEvent.keyboard("{Escape}");

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.click(screen.getByRole("button", { name: "@assets" }));

    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();
    expect(prompt).toHaveValue("@");
    expect(prompt).not.toHaveFocus();
  });

  it("only closes the open popover when clicking another control", async () => {
    renderStudio();

    await userEvent.click(screen.getByRole("button", { name: "Aquile Motion 2" }));
    expect(await screen.findByRole("dialog", { name: "Choose a model" })).toBeInTheDocument();

    const taskGroup = screen.getByRole("group", { name: /Studio$/ });
    const taskTrigger = within(taskGroup).getByRole("button");
    await userEvent.click(taskTrigger);

    expect(screen.queryByRole("dialog", { name: "Choose a model" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitemradio", { name: "Create Video" })).not.toBeInTheDocument();

    await userEvent.click(taskTrigger);
    expect(await screen.findByRole("menuitemradio", { name: "Create Video" })).toBeInTheDocument();
  });

  it("keeps @ references open when the prompt loses focus", async () => {
    renderStudio();
    await selectTask("Create Video");
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "use @");
    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();

    fireEvent.blur(prompt);

    expect(prompt).toHaveValue("use @");
    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();
  });

  it("closes @ references when clicking outside the picker", async () => {
    vi.mocked(useMobile).mockReturnValue(true);
    renderStudio();
    await userEvent.click(screen.getByRole("button", { name: "Studio settings" }));
    expect(screen.queryByText("Task")).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /Add reference/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Image Frame 02" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await userEvent.keyboard("{Escape}");

    const trigger = screen.getByRole("button", { name: "@assets" });
    await userEvent.click(trigger);
    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();

    await userEvent.click(trigger);
    expect(screen.queryByRole("listbox", { name: "Attached references" })).not.toBeInTheDocument();

    await userEvent.click(trigger);
    expect(screen.getByRole("listbox", { name: "Attached references" })).toBeInTheDocument();

    const settingsTrigger = screen.getByRole("button", { name: "Studio settings" });
    await userEvent.click(settingsTrigger);
    expect(screen.queryByRole("listbox", { name: "Attached references" })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Studio settings" })).not.toBeInTheDocument();

    await userEvent.click(settingsTrigger);
    expect(await screen.findByRole("dialog", { name: "Studio settings" })).toBeInTheDocument();
  });

  it("routes a short balance to top-ups", async () => {
    submitGenerationMock.mockResolvedValue({ ok: false, status: 402, message: "Insufficient funds." });

    renderStudio("video", testMediaItems, testModels);
    await generate();

    expect((await screen.findAllByText("Not enough balance")).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Add credits" })).toHaveAttribute("href", "/pricing");
    expect(
      screen.getAllByText("Your balance is too low for this generation. Top up and try again.").length,
    ).toBeGreaterThan(0);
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
        maxPriceMicros: 18_000,
        settings: expect.objectContaining({
          mode: "audio",
          resolution: "MP3",
          durationSeconds: null,
          task: "text_to_speech",
        }),
      }),
    );
  });

  it("keeps loaded assets and only retries a failed page on request", async () => {
    loadMediaPageMock
      .mockResolvedValueOnce({ ok: false, status: 500, message: "Nope." })
      .mockResolvedValueOnce({ ok: true, ownerId: "user-1", items: testMediaItems.slice(10), nextCursor: null });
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

    await selectTask("Create Video");
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Source video" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more items.");
    expect(screen.getByRole("button", { name: "Motion Clip 01" })).toBeInTheDocument();
    expect(document.querySelector("[data-picker-skeleton]")).toBeNull();
    await chooseSource("Viral");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await chooseSource("All");
    expect(loadMediaPageMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Motion Clip 11" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Motion Clip 11" })).toBeInTheDocument();
    expect(loadMediaPageMock).toHaveBeenNthCalledWith(2, { cursor: "cursor-1" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the same pulse from the first picker page through thumbnail loading", async () => {
    let finish!: () => void;
    loadFavoritePageMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ ok: true, ownerId: "user-1", items: testMediaItems.slice(10), nextCursor: null });
        }),
    );
    render(
      <Provider>
        <TooltipProvider>
          <Studio initialMode="video" models={testModels} assets={testMediaItems.slice(0, 6)} />
        </TooltipProvider>
      </Provider>,
    );
    await selectTask("Create Video");
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Source video" }));
    await chooseSource("Favorites");
    const pulses = document.querySelectorAll("[data-picker-skeleton] [data-media-skeleton]");
    expect(pulses).toHaveLength(20);
    await act(async () => finish());
    const tile = await screen.findByRole("button", { name: "Motion Clip 11" });
    expect(tile.querySelector("[data-media-skeleton]")).toBe(pulses[0]);
    expect(loadFavoritePageMock).toHaveBeenCalledTimes(1);
  });

  it("replaces an empty favorites skeleton with a retry after a network error", async () => {
    loadFavoritePageMock
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ ok: true, ownerId: "user-1", items: testMediaItems.slice(10), nextCursor: null });
    globalThis.IntersectionObserver = InViewObserver as never;

    render(
      <Provider>
        <TooltipProvider>
          <Studio
            initialMode="video"
            models={testModels}
            assets={testMediaItems.slice(0, 6)}
            initialFavoritesCursor="favorites-1"
          />
        </TooltipProvider>
      </Provider>,
    );

    await selectTask("Create Video");
    await selectTask("Edit Video");
    await userEvent.click(screen.getByRole("button", { name: "Add reference: Source video" }));

    await chooseSource("Favorites");
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more items.");
    expect(document.querySelector("[data-picker-skeleton]")).toBeNull();
    await chooseSource("All");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await chooseSource("Favorites");
    expect(loadFavoritePageMock).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Motion Clip 11" })).toBeInTheDocument();
    expect(loadFavoritePageMock).toHaveBeenNthCalledWith(2, "favorites-1");
    expect(loadMediaPageMock).not.toHaveBeenCalled();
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
