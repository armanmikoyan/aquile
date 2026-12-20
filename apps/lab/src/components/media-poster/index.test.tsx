import "@/test/setup/media";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MediaPoster } from ".";

describe("media poster", () => {
  it("paints wall posters above the placeholder before hydration handles load", () => {
    const { container } = render(
      <MediaPoster immediate item={{ kind: "video", title: "Wall", poster: "/media/wall.jpg" }} />,
    );
    const poster = container.querySelector("img")!.parentElement;
    expect(poster).toHaveClass("opacity-100");
    expect(poster?.previousElementSibling).toHaveAttribute("data-media-skeleton");
  });

  it("remembers one asset across different placements", () => {
    const item = { kind: "image" as const, title: "Shared", assetId: "shared", poster: "/media/shared.jpg" };
    const first = render(<MediaPoster item={{ ...item, id: "menu" }} />);
    fireEvent.load(screen.getByRole("img"));
    first.unmount();
    const second = render(<MediaPoster item={{ ...item, id: "home" }} />);
    expect(second.container.querySelector("[data-media-skeleton]")).toBeNull();
  });
  it("shows the poster image", () => {
    render(<MediaPoster item={{ kind: "image", title: "Neon Crossing", poster: "/media/01.jpg" }} sizes="200px" />);

    expect(screen.getByRole("img", { name: "Neon Crossing" })).toBeInTheDocument();
  });

  it("keeps a skeleton over a poster until the image is ready", () => {
    const onLoad = vi.fn();
    const { container } = render(
      <MediaPoster
        item={{ kind: "image", title: "Neon Crossing", poster: "/media/01.jpg" }}
        sizes="200px"
        onLoad={onLoad}
      />,
    );
    const image = screen.getByRole("img", { name: "Neon Crossing" });

    expect(container.querySelector("[data-media-skeleton]")).not.toBeNull();
    expect(onLoad).not.toHaveBeenCalled();

    fireEvent.load(image);

    expect(container.querySelector("[data-media-skeleton]")).toBeNull();
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it("keeps a skeleton over a first frame until the video has data", () => {
    const { container } = render(
      <MediaPoster item={{ kind: "video", title: "Upload", src: "/media/01.mp4" }} sizes="200px" />,
    );
    const video = container.querySelector("video")!;

    expect(container.querySelector("[data-media-skeleton]")).not.toBeNull();

    fireEvent.loadedData(video);

    expect(container.querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("defers first-frame traffic until the video approaches the viewport", () => {
    let visible: () => void = () => {
      throw new Error("observer not registered");
    };
    class Observer {
      constructor(callback: IntersectionObserverCallback) {
        visible = () =>
          callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      observe() {}
      disconnect() {}
    }
    const original = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
    try {
      const { container } = render(
        <MediaPoster item={{ kind: "video", title: "Upload", src: "/media/01.mp4" }} sizes="200px" />,
      );

      const video = container.querySelector("video");
      expect(video).toHaveAttribute("src", "/media/01.mp4#t=0.001");
      expect(video).toHaveAttribute("preload", "none");
      visible();
      expect(video).toHaveAttribute("preload", "metadata");
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });

  it("retries an expired signed URL through the stable app URL", () => {
    render(
      <MediaPoster
        item={{
          kind: "image",
          title: "Neon Crossing",
          poster: "https://cdn.test/a.png?sig=old",
          fallbackSrc: "/api/media/a",
        }}
        sizes="200px"
      />,
    );
    const image = screen.getByRole("img", { name: "Neon Crossing" });

    expect(image).toHaveAttribute("src", "https://cdn.test/a.png?sig=old");

    fireEvent.error(image);

    expect(screen.getByRole("img", { name: "Neon Crossing" })).toHaveAttribute("src", "/api/media/a");
  });

  it("renders nothing without a poster or a clip", () => {
    const { container } = render(<MediaPoster item={{ kind: "audio", title: "Voice" }} sizes="200px" />);

    expect(container).toBeEmptyDOMElement();
  });
});
