import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { MediaVideo } from "./media-video";

const video = testMediaItems.find((item) => item.kind === "video")!;

function player(container: HTMLElement) {
  return container.querySelector("video")!;
}

function setMediaState(element: HTMLMediaElement, duration: number) {
  Object.defineProperty(element, "duration", { configurable: true, value: duration });
}

describe("media video", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn(() => Promise.resolve()),
    });
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: vi.fn() });
  });

  it("plays, pauses, mutes, seeks and enters fullscreen", async () => {
    const { container } = render(<MediaVideo item={video} />);
    const element = player(container);

    setMediaState(element, 15);
    fireEvent.loadedMetadata(element);
    fireEvent.loadedData(element);

    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.play(element);
    Object.defineProperty(element, "paused", { configurable: true, value: false });
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(element.muted).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(element.muted).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Unmute" }));
    await userEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    fireEvent.change(screen.getByRole("slider", { name: "Seek" }), { target: { value: "5" } });
    fireEvent.timeUpdate(element);

    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(element.muted).toBe(false);
    expect(HTMLElement.prototype.requestFullscreen).toHaveBeenCalled();
    expect(element.currentTime).toBe(5);
  });

  it("retries muted when the browser blocks audible autoplay", async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"));
    const { container } = render(<MediaVideo item={video} />);
    await screen.findByRole("button", { name: "Unmute" });
    expect(player(container).muted).toBe(true);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  });

  it("restores audible volume after dragging the slider to zero", async () => {
    const { container } = render(<MediaVideo item={video} />);
    const volume = screen.getByRole("slider", { name: "Volume" });
    fireEvent.change(volume, { target: { value: "0.4" } });
    fireEvent.change(volume, { target: { value: "0" } });
    await userEvent.click(screen.getByRole("button", { name: "Unmute" }));
    expect(player(container).volume).toBeGreaterThan(0);
    expect(player(container).muted).toBe(false);
  });

  it("toggles playback when the video is clicked", () => {
    const { container } = render(<MediaVideo item={video} />);

    fireEvent.click(player(container));

    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it("falls back to the media route on error", () => {
    const fallbackSrc = "/api/media/video-1";
    const { container } = render(<MediaVideo item={{ ...video, fallbackSrc }} />);

    fireEvent.error(player(container));

    expect(player(container)).toHaveAttribute("src", fallbackSrc);
  });

  it("keeps the source when there is no fallback", () => {
    const { container } = render(<MediaVideo item={video} />);

    fireEvent.error(player(container));

    expect(player(container)).toHaveAttribute("src", video.src);
  });
});
