import { StudioPromo } from "./studio-promo";
import { SITE_ENTRIES, publicAssets } from "@aquile/site-content";
const openMedia = vi.hoisted(() => vi.fn());
vi.mock("@/components/media-viewer", () => ({ useMediaViewer: () => ({ openMedia }) }));
import { Home } from "./index";
import { VIDEO_GRID_CELLS } from "../video-grid";
import { IMAGE_GRID_CELLS } from "./constants";
import "@/test/setup/media";
import "@/test/mocks/session";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_APP_SHELL_CHROME, shellChromeAtom, type AppShellChrome } from "@/components/shell/state";
import { studioModels } from "@/lib/catalog/snapshot";
import { EMPTY_SITE } from "@/lib/site/constants";
import type { SitePayload } from "@/lib/site/types";
import { testModels } from "@/test/fixtures/catalog";
import { testMediaItems } from "@/test/fixtures/media";
import { TooltipProvider } from "@/ui/tooltip";
import { HomeMediaTile } from "./home-media-tile";

const videoItem = testMediaItems.find((item) => item.kind === "video")!;
const imageItem = testMediaItems.find((item) => item.kind === "image")!;

describe("home media tile", () => {
  it("shows the image without a load event and defers offscreen video players", () => {
    const { container } = render(<HomeMediaTile item={videoItem} />);
    const image = container.querySelector("img")!;
    expect(image.parentElement).toHaveClass("opacity-100");
    expect(image).toHaveAttribute("fetchpriority", "low");
    expect(container.querySelector("video")).toBeNull();
  });

  it("opens video and image tiles in the viewer", async () => {
    const { rerender } = render(<HomeMediaTile item={videoItem} />);
    await userEvent.click(screen.getByRole("button"));
    expect(openMedia).toHaveBeenLastCalledWith(videoItem);

    rerender(<HomeMediaTile item={imageItem} />);
    await userEvent.click(screen.getByRole("button"));
    expect(openMedia).toHaveBeenLastCalledWith(imageItem);
  });

  it("keeps every tile in a section on one forced ratio", () => {
    render(<HomeMediaTile item={videoItem} ratio="3 / 4" />);

    expect(screen.getByRole("button")).toHaveStyle({ aspectRatio: "3 / 4" });
    expect(screen.queryByText("3:4")).not.toBeInTheDocument();
  });
});

it("keeps the composer usable and focused while media and live models stream in", async () => {
  const site = Promise.withResolvers<SitePayload>();
  const chrome = Promise.withResolvers<AppShellChrome>();
  const store = createStore();
  store.set(shellChromeAtom, chrome.promise);
  await act(async () => {
    render(
      <Provider store={store}>
        <TooltipProvider>
          <Home site={site.promise} initialModels={studioModels} />
        </TooltipProvider>
      </Provider>,
    );
  });
  const sections = Array.from(document.querySelectorAll("section"));
  const counts = sections.map((section) => section.querySelectorAll("[data-media-skeleton]").length);
  expect(counts).toEqual([15, 0, VIDEO_GRID_CELLS.length, IMAGE_GRID_CELLS.length, 0]);
  const banner = screen.getByRole("link", { name: "Try Aquile Image Studio" });
  expect(sections[4]).toContainElement(banner);
  expect(banner).toHaveAttribute("href", "/create/image");
  expect(banner.querySelector("h2 img")).toHaveAttribute("src", "/brand/quile-icon-up-to-data.png");
  expect(banner.querySelector("img")).toHaveAttribute("src", "/brand/image-studio.webp");
  expect(banner.querySelector("h2")).toHaveTextContent("Aquile Image Studio");
  expect(screen.getByRole("heading", { name: "Limited time offer: 30% off all models" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Claim 30% off all models" })).toHaveAttribute("href", "/pricing");
  expect(screen.getByRole("link", { name: "Claim 30% off all models" }).querySelector("img")).toHaveAttribute(
    "src",
    "/brand/discount-glass.avif",
  );
  expect(screen.getByRole("link", { name: /Seedance 2\.6/ })).toHaveAttribute(
    "href",
    "/create/video?model=seedance-2-6",
  );
  expect(screen.getByRole("link", { name: /Muse Video 2/ })).toHaveAttribute(
    "href",
    "/create/video?model=muse-video-2",
  );
  expect(screen.getByRole("link", { name: /HappyWan Prime/ })).toHaveAttribute(
    "href",
    "/create/video?model=happywan-prime",
  );
  expect(screen.queryByRole("heading", { name: /Pricing per output/ })).not.toBeInTheDocument();
  const prompt = screen.getByRole("textbox", { name: "Describe your generation" });
  expect(screen.getByRole("button", { name: "16:9" })).toBeEnabled();
  await userEvent.type(prompt, "A sunrise over the sea");

  await act(async () => site.resolve(EMPTY_SITE));
  expect(document.querySelector("[data-media-skeleton]")).toBeNull();
  await act(async () => chrome.resolve({ studio: { ...EMPTY_APP_SHELL_CHROME.studio, models: testModels } }));
  expect(await screen.findByRole("button", { name: "Aquile Motion 2" })).toBeEnabled();
  expect(screen.getByRole("textbox", { name: "Describe your generation" })).toBe(prompt);
  expect(prompt).toHaveValue("A sunrise over the sea");
  expect(prompt).toHaveFocus();
});

it("keeps the portrait wall distinct from Video Studio", () => {
  const { wallColumns, videoItems } = SITE_ENTRIES.home!;
  expect(videoItems).toHaveLength(20);
  expect(VIDEO_GRID_CELLS).toHaveLength(videoItems.length);
  const wall = wallColumns.flat();
  const assets = publicAssets("media.example.com");
  expect(wall).toHaveLength(15);
  expect(new Set([...wall, ...videoItems].map((item) => item.assetId)).size).toBe(wall.length + videoItems.length);
  for (const item of wall) expect(assets[item.wallAssetId!].aspectRatio).toBe("4:5");
});

it("links the muted video promo to Video Studio with automatic looping", () => {
  const seed = SITE_ENTRIES.home!.promoVideo!;
  expect(seed.id).toBe("fleet-collision");
  const src = publicAssets("media.example.com")[seed.assetId]!.url!;
  render(<StudioPromo mode="video" clip={{ src }} />);
  const panel = screen.getByRole("region", { name: "Aquile Video Studio" });
  const link = screen.getByRole("link", { name: "Try Aquile Video Studio" });
  expect(panel.firstElementChild).toBe(link);
  expect(link).toHaveAttribute("href", "/create/video");
  const video = panel.querySelector("video")!;
  expect(link).toContainElement(video);
  expect(link).toContainElement(screen.getByText("Try Video Studio"));
  expect(video.muted).toBe(true);
  expect(video.loop).toBe(true);
  expect(video.autoplay).toBe(true);
  expect(screen.getByRole("heading", { name: "Aquile Video Studio" }).querySelector("img")).toHaveAttribute(
    "src",
    "/brand/quile-icon-up-to-data.png",
  );
  expect(panel.querySelector("button")).toBeNull();
});
