import { setSearchParams } from "@/test/mocks/navigation";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { SITE_ENTRIES, publicAssets, SEED_ASSETS } from "@aquile/site-content";
import { resolveMediaItems } from "@/lib/site/utils";
import { testMediaItems } from "@/test/fixtures/media";
import { EXPLORE_PAGE_SIZE } from "./constants";
import { ExploreKindProvider } from "./explore-kind";
import { ExploreSkeleton } from "./explore-skeleton";
import { ExploreGallery } from "./explore-gallery";

let onIntersect: IntersectionObserverCallback | null = null;
const OriginalObserver = globalThis.IntersectionObserver;

class FakeObserver {
  constructor(callback: IntersectionObserverCallback) {
    onIntersect = callback;
  }
  observe() {}
  disconnect() {}
}

/** A sentinel that is always in view: it reports itself on every observe, like a short page that never fills the screen. */
class InViewObserver {
  private callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }
  observe() {
    queueMicrotask(() => {
      this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    });
  }
  disconnect() {}
}

afterEach(() => {
  onIntersect = null;
  globalThis.IntersectionObserver = OriginalObserver;
});

const catalogue = Array.from({ length: 4 }, (_, copy) =>
  testMediaItems.map((item) => ({ ...item, id: `${copy}-${item.id}` })),
).flat();

const frames = () => screen.getAllByRole("article");

describe("explore gallery", () => {
  it("renders one page without tab totals", () => {
    render(<ExploreGallery items={catalogue} />);

    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
    expect(screen.getByRole("tab", { name: "Video" })).toHaveTextContent(/^Video$/);
    expect(screen.getByRole("tab", { name: "Image" })).toHaveTextContent(/^Image$/);
  });

  it("keeps a tab selected while the gallery loads", async () => {
    const view = render(
      <ExploreKindProvider>
        <ExploreSkeleton />
      </ExploreKindProvider>,
    );
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    view.rerender(
      <ExploreKindProvider>
        <ExploreGallery items={catalogue} />
      </ExploreKindProvider>,
    );
    expect(screen.getByRole("tab", { name: /^Image/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Image results")).toBeInTheDocument();
  });

  it("opens the image tab and updates the URL on switch", async () => {
    setSearchParams("kind=image");
    try {
      const gallery = () => (
        <ExploreKindProvider>
          <ExploreGallery items={catalogue} />
        </ExploreKindProvider>
      );
      const view = render(gallery());
      expect(screen.getByRole("tab", { name: /^Image/ })).toHaveAttribute("aria-selected", "true");
      const video = screen.getByRole("tab", { name: /^Video/ });
      await userEvent.click(video);
      setSearchParams("kind=video");
      view.rerender(gallery());
      expect(screen.getByRole("tab", { name: /^Video/ })).toBe(video);
      expect(video).toHaveAttribute("aria-selected", "true");
      expect(new URLSearchParams(location.search).get("kind")).toBe("video");
    } finally {
      setSearchParams("");
    }
  });

  it("filters by kind", async () => {
    render(<ExploreGallery items={catalogue} />);
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("tab", { name: /^Video/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: /^Image/ }));

    expect(screen.getByText("Image results")).toBeInTheDocument();
    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
  });

  it("opens Studio when neither tab has content", () => {
    render(<ExploreGallery items={[]} />);
    expect(screen.getByRole("link", { name: "Open Studio" })).toHaveAttribute("href", "/create/video");
  });

  it("switches to images from an empty video tab", async () => {
    render(<ExploreGallery items={catalogue.filter((item) => item.kind === "image")} />);
    await userEvent.click(screen.getByRole("tab", { name: /^Video/ }));
    await userEvent.click(screen.getByRole("button", { name: "Browse images" }));
    expect(screen.getByRole("tab", { name: /^Image/ })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps the tabs available on an empty filter", async () => {
    render(<ExploreGallery items={catalogue.filter((item) => item.kind === "video")} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: /^Image/ }));
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Reset filters" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Browse videos" }));
    expect(screen.getByRole("tab", { name: /^Video/ })).toHaveAttribute("aria-selected", "true");
  });

  it("gives videos wider columns and restores the image layout on tab change", async () => {
    render(<ExploreGallery items={catalogue} />);
    const videoGrid = frames()[0].parentElement!.parentElement!;
    expect(videoGrid).toHaveClass("@min-[45rem]:[--cols:3]", "@min-[68rem]:[--cols:4]");
    for (const frame of frames()) {
      expect(frame.parentElement).toHaveClass("w-(--tile)", "@min-[68rem]:inset-(--desktop)");
    }
    await userEvent.click(screen.getByRole("tab", { name: /^Image/ }));
    const imageCell = frames()[0].parentElement!;
    expect(imageCell.parentElement).toHaveClass("lg:[--cols:5]");
  });

  it("appends a whole page without moving the frames already shown", () => {
    globalThis.IntersectionObserver = FakeObserver as never;
    render(<ExploreGallery items={catalogue} />);
    const before = frames().map((frame) => frame.textContent);

    act(() => {
      onIntersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });

    const after = frames();

    expect(after).toHaveLength(EXPLORE_PAGE_SIZE * 2);
    expect(after.slice(0, before.length).map((frame) => frame.textContent)).toEqual(before);
  });

  it("mixes video aspects and loads the remaining clips without moving them", () => {
    globalThis.IntersectionObserver = FakeObserver as never;
    const assets = publicAssets("media.example.com");
    const videos = resolveMediaItems(SITE_ENTRIES.explore!.items, assets).filter((item) => item.kind === "video");
    const featured = resolveMediaItems(SITE_ENTRIES.home!.videoItems, assets);
    expect(featured).toHaveLength(20);
    // Explore preserves saved links while Home uses the landscape Bridge Clash clip.
    const bridge = featured.find((item) => item.id === "bridge-clash")!;
    expect(videos.find((item) => item.id === "bridge-clash-031")).toMatchObject({
      assetId: bridge.assetId,
      src: bridge.src,
    });
    for (const { assetId, src, prompt, referenceThumbnail } of featured) {
      expect(videos).toContainEqual(expect.objectContaining({ assetId, src, prompt, referenceThumbnail }));
    }
    expect(videos).toHaveLength(SITE_ENTRIES.explore!.items.filter((item) => item.kind === "video").length);
    expect(videos.find((item) => item.id === "orange-room-003")).toMatchObject({
      referenceThumbnail: "/studio/video-references/street-style.webp",
      prompt: expect.stringContaining("magenta scarf"),
    });
    expect(videos.find((item) => item.id === "sea-dog-017")).toMatchObject({
      referenceThumbnail: undefined,
      prompt: expect.stringContaining("brindle dog"),
    });
    expect(new Set(videos.slice(0, 5).map((item) => item.aspect)).size).toBe(3);
    expect(new Set(videos.map((item) => item.assetId)).size).toBe(videos.length);
    expect(videos.some((item) => item.id === "extra-time-001")).toBe(true);
    render(<ExploreGallery items={videos} />);
    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
    featured.forEach((item) => {
      if (item === bridge) {
        expect(assets[item.assetId!]).toMatchObject({ width: 1280, height: 720 });
        expect(item.src).toMatch(/\/bridge-clash\/preview\.mp4$/);
        expect(item.previewSrc).toBe(item.src);
        return;
      }
      const { width, height } = assets[item.assetId!];
      if (item.id === "carrier-deep") expect([width, height]).toEqual([2304, 1296]);
      else if (item.id === "frontier-motion-28") expect([width, height]).toEqual([1920, 1080]);
      else expect(width).toBeGreaterThanOrEqual(2560);
      expect(item.src).toMatch(/\/preview\.mp4$/);
      expect(item.previewSrc).toMatch(/\/preview-wall\.mp4$/);
    });
    const first = frames();
    for (let start = EXPLORE_PAGE_SIZE; start < videos.length; start += EXPLORE_PAGE_SIZE) {
      if (start === 70) {
        act(() => screen.getByRole("button", { name: /Load more .*70 of/ }).click());
      } else {
        act(() => {
          onIntersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
        });
      }
    }
    const all = frames();
    expect(all).toHaveLength(videos.length);
    for (const item of featured) {
      expect(screen.getByRole("button", { name: `View ${item.title}` })).toBeInTheDocument();
    }
    const grid = first[0].parentElement!.parentElement!;
    all.forEach((frame) => {
      expect(frame.parentElement!.parentElement).toBe(grid);
      expect(frame.parentElement).toHaveClass("w-(--tile)");
    });
    first.forEach((card, index) => expect(all[index]).toBe(card));
  });

  it("appends system images one page at a time through the final partial page", () => {
    globalThis.IntersectionObserver = FakeObserver as never;
    const images = SITE_ENTRIES.explore!.items.filter((item) => item.kind === "image");
    const ids = new Set(images.map((item) => item.assetId));
    expect(ids.size).toBe(images.length);
    const originals = SEED_ASSETS.filter((asset) => asset.storageKey.startsWith("site/images/"));
    expect(originals.length).toBeGreaterThanOrEqual(136);
    expect(ids.size).toBe(originals.length);
    expect(images.map((item) => item.id)).not.toContain("ice-orchid");
    for (const asset of originals) expect(ids.has(asset.id)).toBe(true);
    expect(SITE_ENTRIES.home!.imageItems).toHaveLength(20);
    render(<ExploreGallery items={resolveMediaItems(images, publicAssets("media.example.com"))} />);
    const first = frames();
    expect(first).toHaveLength(EXPLORE_PAGE_SIZE);
    for (let start = EXPLORE_PAGE_SIZE; start < images.length; start += EXPLORE_PAGE_SIZE) {
      act(() => {
        onIntersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
      });
      const current = frames();
      expect(current).toHaveLength(Math.min(start + EXPLORE_PAGE_SIZE, images.length));
      first.forEach((card, index) => expect(current[index]).toBe(card));
    }
  });

  it("keeps paging while the sentinel stays in view", async () => {
    globalThis.IntersectionObserver = InViewObserver as never;
    render(<ExploreGallery items={catalogue} />);

    await waitFor(() => expect(frames()).toHaveLength(catalogue.filter((item) => item.kind === "video").length), {
      timeout: 3000,
    });
  });
});
