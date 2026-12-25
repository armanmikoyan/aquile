import "@/test/setup/media";
import "@/test/mocks/session";
import { Provider } from "jotai";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testModels } from "@/test/fixtures/catalog";
import { TooltipProvider } from "@/ui/tooltip";
import { Studio } from ".";
import type { StudioRender } from "./types";
import type { EngineGenerationView } from "@/lib/generations/types";
import { generationToRender } from "./utils";

const getGenerationsMock = vi.hoisted(() => vi.fn());
const deleteGenerationMock = vi.hoisted(() => vi.fn());

vi.mock("./hooks/use-model-availability", () => ({
  useModelAvailability: () => ({ checking: false, unavailable: false }),
}));
vi.mock("./actions", () => ({
  submitGeneration: vi.fn(),
  readStudioBalance: vi.fn().mockResolvedValue(null),
  deleteGeneration: deleteGenerationMock,
  revalidateUserMedia: vi.fn(),
}));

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

function generation(id: string, prompt: string): EngineGenerationView {
  return {
    id,
    status: "succeeded",
    prompt,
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
    priceMicros: 430_000,
    currency: "USD",
    outputAssetId: `asset-${id}`,
    output: {
      id: `asset-${id}`,
      kind: "video",
      origin: "generated",
      contentType: "video/mp4",
      sizeBytes: 1024,
      width: 1280,
      height: 720,
      durationMs: 5000,
      aspectRatio: "16:9",
      createdAt: "2026-11-26T09:00:00.000Z",
      url: "https://example.com/out.mp4",
      urlExpiresAt: null,
      status: "ready",
    },
    failureCode: null,
    createdAt: "2026-11-26T09:00:00.000Z",
    completedAt: "2026-11-26T09:01:00.000Z",
  };
}

function renderStudio(initialGenerations: StudioRender[], cursor: string | null) {
  return render(
    <Provider>
      <TooltipProvider>
        <Studio
          initialMode="video"
          models={testModels}
          initialGenerations={initialGenerations}
          initialGenerationsCursor={cursor}
        />
      </TooltipProvider>
    </Provider>,
  );
}

describe("studio generation history", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    getGenerationsMock.mockReset();
    deleteGenerationMock.mockReset();
    deleteGenerationMock.mockResolvedValue({ ok: true });
    globalThis.IntersectionObserver = InViewObserver as never;
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
  });

  it("shows the loaded generations and loads the next page in view", async () => {
    const first = generationToRender(generation("11111111-1111-4111-8111-111111111111", "first prompt"), "Motion");
    const second = generation("22222222-2222-4222-8222-222222222222", "second prompt");
    getGenerationsMock.mockResolvedValue({ ok: true, generations: [second], nextCursor: null, total: 2 });

    renderStudio([first], "cursor-1");

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(await screen.findByText("All generations")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "first prompt" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "second prompt" })).toBeInTheDocument();
    expect(getGenerationsMock).toHaveBeenCalledWith("video", "cursor-1");
  });

  it("deletes a finished generation and removes it from the rail", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const first = generationToRender(generation(id, "first prompt"), "Motion");

    renderStudio([first], null);
    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove generation" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm remove" }));

    await waitFor(() => expect(deleteGenerationMock).toHaveBeenCalledWith(id));
    await waitFor(() => expect(screen.queryByRole("button", { name: "first prompt" })).not.toBeInTheDocument());
  });

  it("keeps the take when the server refuses to remove it", async () => {
    const first = generationToRender(generation("11111111-1111-4111-8111-111111111111", "first prompt"), "Motion");
    deleteGenerationMock.mockResolvedValue({ ok: false, status: 409, message: "Not finished." });

    renderStudio([first], null);
    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove generation" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm remove" }));

    await waitFor(() => expect(deleteGenerationMock).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "first prompt" })).toBeInTheDocument();
  });

  it("cancels a confirmation when switching to another take", async () => {
    const first = generationToRender(generation("1", "first prompt"), "Motion");
    const second = generationToRender(generation("2", "second prompt"), "Motion");
    renderStudio([first, second], null);
    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    await userEvent.click(await screen.findByRole("button", { name: "first prompt" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove generation" }));
    await userEvent.click(screen.getByRole("button", { name: "second prompt" }));
    expect(screen.queryByRole("button", { name: "Confirm remove" })).not.toBeInTheDocument();
    expect(deleteGenerationMock).not.toHaveBeenCalled();
  });

  it("allows a reused source video outside the library page to be removed", async () => {
    const take = generation("1", "edit @Video 1");
    take.settings.task = "video_to_video";
    take.inputs = [{ assetId: "old-clip", role: "source_video", kind: "video", url: "https://example.com/old.mp4" }];
    renderStudio([generationToRender(take, "Motion")], null);
    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Reuse settings" }));
    const add = screen.getByRole("button", { name: "Add reference: Source video" });
    expect(add).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Remove Video 1" }));
    expect(add).toBeEnabled();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("edit");
  });

  it.each(["server", "network"])(
    "preserves the failed history cursor after a %s error until retry",
    async (failure) => {
      const first = generationToRender(generation("1", "first prompt"), "Motion");
      if (failure === "server") getGenerationsMock.mockResolvedValueOnce({ ok: false, status: 500, message: "Nope." });
      else getGenerationsMock.mockRejectedValueOnce(new Error("network"));
      getGenerationsMock.mockResolvedValueOnce({
        ok: true,
        generations: [generation("2", "second prompt")],
        nextCursor: "cursor-1",
        total: 2,
      });

      renderStudio(failure === "server" ? [first] : [], "cursor-1");
      await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

      expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more items.");
      expect(document.querySelector("[data-generation-skeleton]")).toBeNull();
      if (failure === "server") expect(screen.getByRole("button", { name: "first prompt" })).toBeInTheDocument();
      expect(getGenerationsMock).toHaveBeenCalledTimes(1);
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(await screen.findByRole("button", { name: "second prompt" })).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(getGenerationsMock.mock.calls).toEqual([
        ["video", "cursor-1"],
        ["video", "cursor-1"],
      ]);
    },
  );

  it("ignores a different account's stored jobs and deleted outputs", async () => {
    const first = generation("11111111-1111-4111-8111-111111111111", "first prompt");
    const stale = generationToRender(generation("33333333-3333-4333-8333-333333333333", "stale prompt"), "Motion");

    window.sessionStorage.setItem(
      "studio:renders:v3:video",
      JSON.stringify({ renders: [{ ...stale, status: "running", output: null }], activeRenderId: stale.id }),
    );

    renderStudio([generationToRender(first, "Motion"), { ...stale, output: null }], null);

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(await screen.findByRole("button", { name: "first prompt" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: "stale prompt" })).not.toBeInTheDocument());
  });
});

vi.mock("@/lib/media/client", () => ({ getGenerationStatuses: vi.fn(), getGenerations: getGenerationsMock }));
