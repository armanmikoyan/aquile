import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { MediaAudio } from "./media-audio";
import type { MediaItem } from "@/lib/media/types";

const image = testMediaItems.find((item) => item.kind === "image")!;
const audio: MediaItem = {
  ...image,
  id: "audio-1",
  kind: "audio",
  src: "https://r2.test/audio/score.mp3",
  poster: undefined,
  duration: "0:45",
};

function media(container: HTMLElement) {
  return container.querySelector("audio")!;
}

function setDuration(element: HTMLMediaElement, duration: number) {
  Object.defineProperty(element, "duration", { configurable: true, value: duration });
}

describe("media audio", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  it("plays, pauses, mutes and seeks", async () => {
    const { container } = render(<MediaAudio item={audio} />);
    const player = media(container);

    setDuration(player, 45);
    fireEvent.loadedMetadata(player);

    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.play(player);
    Object.defineProperty(player, "paused", { configurable: true, value: false });

    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(player.muted).toBe(true);

    fireEvent.change(screen.getByRole("slider", { name: "Seek" }), { target: { value: "10" } });
    expect(player.currentTime).toBe(10);

    fireEvent.timeUpdate(player);
    expect(screen.getByText("0:45")).toBeInTheDocument();
  });

  it("falls back to the media route when playback fails", () => {
    const fallbackSrc = "/api/media/audio-1";
    const { container } = render(<MediaAudio item={{ ...audio, fallbackSrc }} />);

    fireEvent.error(media(container));

    expect(media(container)).toHaveAttribute("src", fallbackSrc);
  });

  it("keeps the source when there is no fallback", () => {
    const { container } = render(<MediaAudio item={audio} />);

    fireEvent.error(media(container));

    expect(media(container)).toHaveAttribute("src", audio.src);
  });
});
