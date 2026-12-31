import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { StudioPreviewStage } from "./studio-preview-stage";
import type { MediaItem } from "@/lib/media/types";
import type { StudioRender, StudioState } from "./types";

const video = testMediaItems[0]!;
const image = testMediaItems[1]!;
const audio = {
  ...video,
  id: "audio-1",
  title: "Voice take",
  kind: "audio",
  src: "https://r2.test/audio/voice.mp3",
  poster: "",
} as MediaItem;

function studio(overrides: Partial<StudioState> = {}) {
  return {
    active: video,
    activeRender: null,
    aspect: "16:9",
    audio: true,
    durationLabel: "0:15",
    isAudio: false,
    isVideo: true,
    mode: "video",
    task: "text_to_video",
    taskLabel: "Generate Video",
    ...overrides,
  } as unknown as StudioState;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("StudioPreviewStage", () => {
  it("plays, pauses and mutes the video from the overlay", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<StudioPreviewStage studio={studio()} />);
    const videoElement = container.querySelector("video")!;

    play.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(play).toHaveBeenCalled();

    Object.defineProperty(videoElement, "paused", { configurable: true, get: () => false });
    fireEvent.loadedData(videoElement);
    fireEvent.timeUpdate(videoElement);
    fireEvent.play(videoElement);
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(pause).toHaveBeenCalled();
    fireEvent.pause(videoElement);

    expect(videoElement.muted).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(videoElement.muted).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Unmute" }));
    expect(videoElement.muted).toBe(false);
    expect(screen.getByRole("button", { name: "Mute" })).toBeInTheDocument();
  });

  it("seeks and enters fullscreen", async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });

    const { container } = render(<StudioPreviewStage studio={studio()} />);
    const videoElement = container.querySelector("video")!;
    let time = 0;

    Object.defineProperty(videoElement, "duration", { configurable: true, value: 12 });
    Object.defineProperty(videoElement, "currentTime", {
      configurable: true,
      get: () => time,
      set: (value: number) => {
        time = value;
      },
    });
    fireEvent.loadedMetadata(videoElement);

    fireEvent.change(screen.getByRole("slider", { name: "Seek" }), { target: { value: "4" } });
    expect(time).toBe(4);

    await userEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(requestFullscreen).toHaveBeenCalled();
  });

  it("exits fullscreen when already fullscreen", async () => {
    const exitFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exitFullscreen });
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: document.body });

    try {
      render(<StudioPreviewStage studio={studio()} />);
      await userEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
      expect(exitFullscreen).toHaveBeenCalled();
    } finally {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
    }
  });

  it("keeps the poster and drops controls when the video fails", () => {
    const { container } = render(<StudioPreviewStage studio={studio()} />);

    fireEvent.error(container.querySelector("video")!);

    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
    expect(container.querySelector("video")).toHaveAttribute("poster", video.poster);
  });

  it("keeps playback controls available when audio generation is off", () => {
    render(<StudioPreviewStage studio={studio({ audio: false })} />);

    expect(screen.getByRole("button", { name: "Mute" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
  });

  it("uses the selected take's duration rather than the draft", () => {
    const activeRender = { output: video, settings: { audio: false, durationSeconds: 8 } } as StudioRender;
    render(<StudioPreviewStage studio={studio({ activeRender })} />);
    expect(screen.getByRole("button", { name: "Mute" })).toBeInTheDocument();
    expect(screen.getByText(/8s/)).toBeInTheDocument();
    expect(screen.queryByText(/0:15/)).not.toBeInTheDocument();
  });

  it("renders audio with the wave and controls", () => {
    const { container } = render(
      <StudioPreviewStage studio={studio({ active: audio, isAudio: true, isVideo: false })} />,
    );

    expect(container.querySelector("audio")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("tracks audio metadata and drops controls after a failure", () => {
    const { container } = render(
      <StudioPreviewStage studio={studio({ active: audio, isAudio: true, isVideo: false })} />,
    );
    const audioElement = container.querySelector("audio")!;

    Object.defineProperty(audioElement, "duration", { configurable: true, value: 8 });
    fireEvent.loadedMetadata(audioElement);
    fireEvent.timeUpdate(audioElement);
    fireEvent.play(audioElement);
    fireEvent.pause(audioElement);

    expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute("max", "8");

    fireEvent.error(audioElement);
    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  });

  it("renders images without playback controls", () => {
    render(<StudioPreviewStage studio={studio({ active: image, isAudio: false, isVideo: false })} />);

    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
    expect(screen.getByAltText(image.title)).toBeInTheDocument();
  });

  it("shows the guide when there is no active take", () => {
    render(<StudioPreviewStage studio={studio({ active: null, activeRender: null })} />);

    expect(screen.getByText("Generate Video")).toBeInTheDocument();
  });
});
