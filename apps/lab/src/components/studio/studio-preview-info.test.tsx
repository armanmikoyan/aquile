import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { TooltipProvider } from "@/ui/tooltip";
import { StudioPreviewInfo } from "./studio-preview-info";
import type { StudioRender, StudioState } from "./types";

const item = testMediaItems[0]!;
const imageItem = testMediaItems[1]!;

function renderInfo(overrides: Partial<StudioRender> = {}, assets: typeof testMediaItems = []) {
  const activeRender: StudioRender = {
    id: "render-1",
    generationId: "generation-1",
    prompt: "",
    modelId: "model-1",
    modelName: "Seedance",
    settings: {
      mode: "video",
      resolution: "720p",
      aspectRatio: "16:9",
      durationSeconds: null,
      audio: false,
      task: null,
    },
    inputs: [],
    status: "failed",
    price: 0.43,
    createdAt: "2026-11-26T09:00:00.000Z",
    output: null,
    failureCode: null,
    ...overrides,
  };
  const reuseRender = vi.fn();
  const removeRender = vi.fn();
  const setTask = vi.fn();
  const setPreviewTab = vi.fn();
  const studio = {
    activeRender,
    mode: "video",
    reuseRender,
    removeRender,
    setTask,
    setPreviewTab,
    assets,
  } as unknown as StudioState;

  render(
    <TooltipProvider>
      <StudioPreviewInfo studio={studio} />
    </TooltipProvider>,
  );

  return { reuseRender, removeRender, setTask, setPreviewTab };
}

describe("StudioPreviewInfo", () => {
  it("renders nothing without an active render", () => {
    const { container } = render(
      <TooltipProvider>
        <StudioPreviewInfo studio={{ activeRender: null } as unknown as StudioState} />
      </TooltipProvider>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders image settings without a task", () => {
    renderInfo({
      settings: {
        mode: "image",
        resolution: "1 MP",
        aspectRatio: "1:1",
        durationSeconds: null,
        audio: false,
        task: null,
      },
    });

    expect(screen.getByText("Settings")).toBeInTheDocument();
    expect(screen.getByText("1 MP")).toBeInTheDocument();
    expect(screen.getByText(/1:1/)).toBeInTheDocument();
  });

  it("renders audio settings with a format and no aspect ratio", () => {
    renderInfo({
      settings: {
        mode: "audio",
        resolution: "MP3",
        aspectRatio: "1:1",
        durationSeconds: 5,
        audio: false,
        task: "text_to_audio",
      },
    });

    expect(screen.getByText("Format")).toBeInTheDocument();
    expect(screen.getByText("MP3")).toBeInTheDocument();
    expect(screen.queryByText("Aspect ratio")).not.toBeInTheDocument();
  });

  it("shows a failed render without prompt, output or failure code", async () => {
    const { reuseRender } = renderInfo();

    expect(screen.getByText(/The take failed before producing an output/)).toBeInTheDocument();
    expect(screen.getByText("No prompt")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open asset" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Download" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reuse settings" }));

    expect(reuseRender).toHaveBeenCalledWith(expect.objectContaining({ id: "render-1" }));
  });

  it("shows every referenced asset", () => {
    renderInfo({ inputs: [{ assetId: imageItem.id, role: "reference_image" as const }] }, [imageItem]);

    expect(screen.getByText("Assets")).toBeInTheDocument();
    expect(screen.getByAltText(imageItem.title)).toBeInTheDocument();
  });

  it("removes the generation after confirmation", async () => {
    const { removeRender } = renderInfo({
      status: "succeeded",
      output: item,
      settings: {
        mode: "video",
        resolution: "720p",
        aspectRatio: "16:9",
        durationSeconds: 5,
        audio: true,
        task: "text_to_video",
      },
    });

    await userEvent.click(screen.getByRole("button", { name: "Remove generation" }));
    expect(removeRender).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    expect(removeRender).toHaveBeenCalledWith("render-1");
  });

  it("cancels removing a generation", async () => {
    const { removeRender } = renderInfo({ status: "succeeded", output: item });

    await userEvent.click(screen.getByRole("button", { name: "Remove generation" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(removeRender).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Confirm remove" })).not.toBeInTheDocument();
  });

  it("shows a ready render with task, duration, audio, output and download", () => {
    renderInfo({
      status: "succeeded",
      prompt: "a lighthouse",
      output: item,
      settings: {
        mode: "video",
        resolution: "720p",
        aspectRatio: "16:9",
        durationSeconds: 5,
        audio: true,
        task: "text_to_video",
      },
    });

    expect(screen.getByText("a lighthouse")).toBeInTheDocument();
    expect(screen.getByText("5s")).toBeInTheDocument();
    expect(screen.getByText("Audio")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", `/api/media/${item.id}?download=1`);
  });
});
