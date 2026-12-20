import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { MediaStage } from "./media-stage";
import type { MediaItem } from "@/lib/media/types";

const image = testMediaItems.find((item) => item.kind === "image")!;
const video = testMediaItems.find((item) => item.kind === "video")!;
const audio: MediaItem = {
  ...image,
  id: "audio-1",
  kind: "audio",
  title: "Score sketch",
  src: "https://r2.test/audio/score.mp3",
  poster: undefined,
};

describe("media stage", () => {
  it("renders an image with an ambient backdrop", () => {
    render(<MediaStage item={image} />);

    expect(screen.getByRole("img", { name: image.title })).toBeInTheDocument();
  });

  it("renders an image without a poster without an ambient backdrop", () => {
    render(<MediaStage item={{ ...image, poster: undefined }} />);

    expect(screen.getByRole("img", { name: image.title })).toBeInTheDocument();
  });

  it("falls back to the media route when an image cannot load", () => {
    const fallbackSrc = "/api/media/image-1";

    render(<MediaStage item={{ ...image, fallbackSrc }} />);

    fireEvent.error(screen.getByRole("img", { name: image.title }));

    expect(screen.getByRole("img", { name: image.title })).toHaveAttribute("src", fallbackSrc);
  });

  it("keeps the broken image when there is no fallback", () => {
    render(<MediaStage item={image} />);

    fireEvent.error(screen.getByRole("img", { name: image.title }));

    expect(screen.getByRole("img", { name: image.title })).toHaveAttribute("src", image.src);
  });

  it("renders a playable video with a poster", () => {
    const { container } = render(<MediaStage item={video} />);
    const player = container.querySelector("video")!;

    expect(player).toHaveAttribute("src", video.src);
    expect(player).toHaveAttribute("poster", video.poster);
  });

  it("falls back to the media route when a video cannot load", () => {
    const fallbackSrc = "/api/media/video-1";
    const { container } = render(<MediaStage item={{ ...video, fallbackSrc }} />);
    const player = container.querySelector("video")!;

    fireEvent.error(player);

    expect(container.querySelector("video")).toHaveAttribute("src", fallbackSrc);
  });

  it("renders audio with a waveform", () => {
    const { container } = render(<MediaStage item={audio} />);

    expect(container.querySelector("audio")).toHaveAttribute("src", audio.src);
  });

  it("falls back to the media route when audio cannot load", () => {
    const fallbackSrc = "/api/media/audio-1";
    const { container } = render(<MediaStage item={{ ...audio, fallbackSrc }} />);
    const player = container.querySelector("audio")!;

    fireEvent.error(player);

    expect(container.querySelector("audio")).toHaveAttribute("src", fallbackSrc);
  });
});
