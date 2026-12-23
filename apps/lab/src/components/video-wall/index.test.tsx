import "@/test/setup/media";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testWallColumns } from "@/test/fixtures/media";
import { VideoWall } from ".";
import { WALL_FAST_SECONDS, WALL_IDLE_FALLBACK_MS, WALL_REPEAT_DELAY_MS, WALL_SLOW_SECONDS } from "./constants";

/** Make the wall believe it is rendering at a given viewport width. */
function mockViewport(width: number) {
  const impl = (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);

    return {
      matches: min ? width >= Number(min[1]) : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
  };

  if (vi.isMockFunction(window.matchMedia)) {
    vi.mocked(window.matchMedia).mockImplementation(impl);
  } else {
    vi.spyOn(window, "matchMedia").mockImplementation(impl);
  }
}

describe("video wall", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockViewport(1440);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("repeats every column for a seamless loop", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    expect(container.querySelectorAll("[data-wall-tile]")).toHaveLength(30);
  });

  it("mounts only the columns that fit the viewport", () => {
    const { container, unmount } = render(<VideoWall columns={testWallColumns} />);
    expect(container.querySelectorAll(".wall-column")).toHaveLength(5);
    unmount();

    mockViewport(768);
    const tablet = render(<VideoWall columns={testWallColumns} />);
    expect(tablet.container.querySelectorAll(".wall-column")).toHaveLength(4);
    tablet.unmount();

    mockViewport(390);
    const phone = render(<VideoWall columns={testWallColumns} />);
    expect(phone.container.querySelectorAll(".wall-column")).toHaveLength(2);
    expect(phone.container.querySelectorAll("[data-wall-tile]")).toHaveLength(12);
  });

  it("prioritizes first-pass posters without promoting the loop copies", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);
    const groups = container.querySelectorAll(".wall-column-group");
    expect(groups[4].querySelector("img")).toHaveAttribute("fetchpriority", "high");
    expect(groups[5].querySelector("img")).not.toHaveAttribute("fetchpriority");
    expect(groups[0].querySelector("img")).toHaveAttribute("sizes", expect.stringContaining("25vw"));
  });

  it("gives the narrow layouts matching, minimal gaps", () => {
    mockViewport(390);
    const { container } = render(<VideoWall columns={testWallColumns} />);

    expect(container.querySelector(".wall-column")?.parentElement).toHaveClass("gap-gallery", "px-gallery", "sm:gap-2");
  });

  it("mirrors the slow and fast speeds from the edges", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);
    const durations = [...container.querySelectorAll<HTMLElement>(".wall-column")].map(
      (column) => column.style.animationDuration,
    );

    expect(durations).toEqual([
      `${WALL_SLOW_SECONDS}s`,
      `${WALL_FAST_SECONDS}s`,
      `${WALL_SLOW_SECONDS}s`,
      `${WALL_FAST_SECONDS}s`,
      `${WALL_SLOW_SECONDS}s`,
    ]);
  });

  it("leaves each column at its own content height so one repeat fills the loop", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    // A column stretched to the hero would make the animation's `-50%` shorter
    // than the repeated group and jump at the seam.
    for (const column of container.querySelectorAll(".wall-column")) {
      expect(column).toHaveClass("self-start");
    }
  });

  it("paints posters before mounting any clip", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    expect(container.querySelectorAll("img")).toHaveLength(30);
    expect(container.querySelectorAll("video")).toHaveLength(0);

    act(() => {
      vi.advanceTimersByTime(WALL_IDLE_FALLBACK_MS);
    });

    expect(container.querySelectorAll("img")).toHaveLength(30);
    expect(container.querySelectorAll("video").length).toBeGreaterThan(0);
  });

  it("preloads only the single leading clip", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    act(() => {
      vi.advanceTimersByTime(WALL_IDLE_FALLBACK_MS);
    });

    const videos = container.querySelectorAll("video");
    expect(videos[0]).toHaveAttribute("preload", "auto");
    expect(videos[1]).toHaveAttribute("preload", "none");
  });

  it("mounts the repeated copy only after the first pass has the wall to itself", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    act(() => {
      vi.advanceTimersByTime(WALL_IDLE_FALLBACK_MS);
    });

    const tiles = testWallColumns.flat().length;
    expect(container.querySelectorAll("video")).toHaveLength(tiles);

    act(() => {
      vi.advanceTimersByTime(WALL_REPEAT_DELAY_MS);
    });

    expect(container.querySelectorAll("video")).toHaveLength(tiles * 2);
  });

  it("streams the full-resolution wall encode", () => {
    const { container } = render(<VideoWall columns={testWallColumns} />);

    act(() => {
      vi.advanceTimersByTime(WALL_IDLE_FALLBACK_MS);
    });

    const videos = [...container.querySelectorAll("video")];
    expect(videos).not.toHaveLength(0);
    for (const video of videos) {
      expect(video.getAttribute("src")).toMatch(/\/preview-wall\.mp4$/);
    }
  });
});
