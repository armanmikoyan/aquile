import "@/test/setup/media";
import "@/test/mocks/session";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { fetchMock } from "@/test/mocks/fetch";
import { setPathname } from "@/test/mocks/navigation";
import { useMobile } from "@/hooks/use-mobile";

vi.mock("@/hooks/use-mobile", async (original) => ({
  ...(await original<typeof import("@/hooks/use-mobile")>()),
  useMobile: vi.fn(() => false),
}));

const removeAssetMock = vi.hoisted(() => vi.fn());
const getAssetGenerationMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({ removeAsset: removeAssetMock }));
vi.mock("@/lib/media/client", () => ({ getAssetGeneration: getAssetGenerationMock }));

import { SITE_ENTRIES, publicAssets } from "@aquile/site-content";
import { resolveMediaItem } from "@/lib/site/utils";
import { GridPreview } from "@/components/video-player/grid-preview";
import { MediaVideo } from "./media-video";
import { MediaViewerProvider, useMediaViewer } from ".";
import type { MediaItem } from "@/lib/media/types";

const owned: MediaItem = {
  ...testMediaItems.find((item) => item.kind === "image")!,
  assetId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  origin: "generated",
};

function Trigger({ item }: { item: MediaItem }) {
  const { openMedia } = useMediaViewer();

  return (
    <button type="button" onClick={() => openMedia(item, { favorite: true })}>
      Open viewer
    </button>
  );
}

describe("media viewer", () => {
  beforeEach(() => {
    vi.mocked(useMobile).mockReturnValue(false);
    removeAssetMock.mockReset();
    removeAssetMock.mockResolvedValue({ ok: true });
    getAssetGenerationMock.mockReset();
    getAssetGenerationMock.mockResolvedValue(null);
  });

  it("replaces the Rain Archer preview with one player and suggests a model", async () => {
    const seed = SITE_ENTRIES.explore!.items.find((entry) => entry.id === "rain-archer")!;
    const item = resolveMediaItem(seed, publicAssets("media.example.com"))!;
    render(
      <MediaViewerProvider>
        <GridPreview src={item.previewSrc ?? item.src} />
        <Trigger item={item} />
      </MediaViewerProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    expect(screen.getByText("Suggested model")).toBeInTheDocument();
    expect(screen.getByText("Seedance 2.6")).toBeInTheDocument();
    expect(document.querySelectorAll("video")).toHaveLength(1);
  });

  it.each(["image", "video"] as const)("shows the text-only %s feature without assets", async (kind) => {
    const item = {
      ...testMediaItems.find((entry) => entry.kind === kind)!,
      origin: undefined,
      sourceModel: "Catalog model",
      referenceThumbnail: undefined,
    };
    render(
      <MediaViewerProvider>
        <Trigger item={item} />
      </MediaViewerProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    expect(screen.getByText(kind === "image" ? "Text to Image" : "Text to Video")).toBeInTheDocument();
    expect(screen.getByText("Catalog model")).toBeInTheDocument();
    expect(screen.queryByText("Assets")).not.toBeInTheDocument();
  });

  it("shows only the reference thumbnail in example assets", async () => {
    const item: MediaItem = {
      ...testMediaItems.find((entry) => entry.kind === "video")!,
      origin: undefined,
      assetId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      prompt: "Start from @Image 1.",
      referenceThumbnail: "/reference.webp",
    };
    render(
      <MediaViewerProvider>
        <Trigger item={item} />
      </MediaViewerProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    expect(screen.getByText("Prompt")).toBeInTheDocument();
    expect(screen.getByText("Assets")).toBeInTheDocument();
    expect(screen.getByText("@Image 1")).toBeInTheDocument();
    expect(screen.getByTestId("reference-thumb")).toBeInTheDocument();
    expect(screen.getByText("Image to Video")).toBeInTheDocument();
    expect(screen.queryByText("Use first frame")).not.toBeInTheDocument();
  });

  it("drags from the details body and cancels without activating an action", async () => {
    vi.mocked(useMobile).mockReturnValue(true);
    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    const title = screen.getByRole("heading", { name: owned.title });
    const panel = screen.getByRole("complementary");
    const start = [{ clientX: 50, clientY: 610 }];
    const move = [{ clientX: 50, clientY: 490 }];
    fireEvent.touchStart(title, { touches: start, changedTouches: start });
    fireEvent.touchMove(title, { touches: move, changedTouches: move });
    expect(panel).toHaveAttribute("data-dragging");
    expect(panel.style.height).toBe("120px");
    fireEvent.touchCancel(title);
    expect(panel.style.height).toBe("");
    expect(panel).toHaveAttribute("data-expanded", "false");
  });

  it("opens a full-screen dialog with the asset, details and actions", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ user: { id: "user-1" } }));
    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const model = screen.getByText(owned.model);
    await userEvent.click(screen.getByRole("button", { name: "Expand asset details" }));
    expect(screen.getByText(owned.model)).toBe(model);
    expect(screen.getByRole("button", { name: "Collapse asset details" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: owned.title })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Recreate" })).not.toBeInTheDocument();
    const download = await screen.findByRole("link", { name: "Download" });
    expect(download).toHaveAttribute("href", `/api/media/${owned.assetId}?download=1`);
    expect(download).toHaveAttribute("download");
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(screen.getByText(owned.model)).toBeInTheDocument();
    expect(screen.queryByText("$0.07")).not.toBeInTheDocument();
  });

  it("sends anonymous downloads to sign-in with a return path to Explore", async () => {
    setPathname("/explore");
    render(
      <MediaViewerProvider>
        <Trigger item={testMediaItems[1]!} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    const download = await screen.findByRole("link", { name: "Download" });
    expect(download).toHaveAttribute("href", "/login?next=%2Fexplore");
    expect(download).not.toHaveAttribute("download");
  });

  it("omits the cost of a generated asset when the price is unknown", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={{ ...owned, cost: 0 }} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(screen.queryByText("Cost")).not.toBeInTheDocument();
    expect(screen.queryByText("Free")).not.toBeInTheDocument();
  });

  it("removes an owned asset after confirmation", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm remove" }));

    expect(removeAssetMock).toHaveBeenCalledWith(owned.assetId);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the viewer from the close control", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    await userEvent.click(screen.getByRole("button", { name: "Close viewer" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps Recreate for videos", async () => {
    const video = { ...owned, kind: "video" as const };
    render(
      <MediaViewerProvider>
        <Trigger item={video} />
      </MediaViewerProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    expect(screen.getByRole("link", { name: "Recreate" })).toHaveAttribute(
      "href",
      `/create/video?recreate=${video.assetId}`,
    );
  });

  it("can cancel a removal", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(removeAssetMock).not.toHaveBeenCalled();
  });

  it("reports a failed removal and keeps the viewer open", async () => {
    removeAssetMock.mockResolvedValue({ ok: false, message: "Asset not found." });

    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm remove" }));

    expect(await screen.findByText("Asset not found.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows uploaded, free and promptless assets without a prompt query", async () => {
    const uploaded: MediaItem = {
      ...owned,
      prompt: "",
      cost: 0,
      duration: undefined,
      origin: "uploaded",
      title: "",
    };

    render(
      <MediaViewerProvider>
        <Trigger item={uploaded} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(screen.getByRole("heading", { name: "Untitled frame" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Recreate" })).not.toBeInTheDocument();
    expect(screen.queryByText("Cost")).not.toBeInTheDocument();
    expect(screen.queryByText("Added")).not.toBeInTheDocument();
    expect(screen.getByText("No prompt was saved for this frame.")).toBeInTheDocument();
  });

  it("shows the generation prompt and referenced assets", async () => {
    getAssetGenerationMock.mockResolvedValue({
      id: "gggggggg-gggg-4ggg-8ggg-gggggggggggg",
      prompt: "Use @Image 1 as the subject",
      modelId: "mdl_generated",
      modelName: "Generated Model",
      task: "image_to_image",
      inputs: [
        {
          assetId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          role: "reference_image",
          url: "https://cdn.test/reference.png",
          kind: "image",
        },
      ],
    });

    render(
      <MediaViewerProvider>
        <Trigger item={owned} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(await screen.findByText("Generated Model")).toBeInTheDocument();
    expect(screen.getByText("Image to Image")).toBeInTheDocument();
    expect(screen.getAllByText("@Image 1")).toHaveLength(1);

    fireEvent.mouseEnter(screen.getByText("@Image 1"));

    expect(screen.getByTestId("prompt-reference-preview")).toBeInTheDocument();
  });

  it("renders an embedded generation immediately without fetching", async () => {
    const generation = {
      id: "gggggggg-gggg-4ggg-8ggg-gggggggggggg",
      prompt: "Use @Image 1 as the subject",
      modelId: "mdl_embedded",
      modelName: "Seedance 1",
      inputs: [
        {
          assetId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          role: "reference_image",
          kind: "image" as const,
        },
      ],
    };

    render(
      <MediaViewerProvider>
        <Trigger item={{ ...owned, generation, prompt: "" }} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(screen.getByText("Seedance 1")).toBeInTheDocument();
    expect(screen.queryByText("mdl_embedded")).not.toBeInTheDocument();
    expect(screen.getByText("@Image 1")).toBeInTheDocument();
    expect(screen.getByTestId("reference-thumb")).toBeInTheDocument();
    expect(getAssetGenerationMock).not.toHaveBeenCalled();
  });

  it("plays an attached video in place on hover", async () => {
    const generation = {
      id: "gggggggg-gggg-4ggg-8ggg-gggggggggggg",
      prompt: "Use @Video 1 as the source",
      modelId: "mdl_video",
      inputs: [
        {
          assetId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          role: "source_video",
          kind: "video" as const,
        },
      ],
    };

    render(
      <MediaViewerProvider>
        <Trigger item={{ ...owned, generation, prompt: "" }} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    const thumb = screen.getByTestId("reference-thumb");

    expect(screen.queryByTestId("reference-hover-video")).toBeNull();

    fireEvent.mouseEnter(thumb);
    expect(screen.getByTestId("reference-hover-video")).toHaveAttribute("autoplay");

    fireEvent.mouseLeave(thumb);
    expect(screen.queryByTestId("reference-hover-video")).toBeNull();
  });

  it("hides MIME type prompts", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={{ ...owned, prompt: "video/mp4" }} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    await waitFor(() => expect(getAssetGenerationMock).toHaveBeenCalled());
    expect(await screen.findByText("No prompt was saved for this frame.")).toBeInTheDocument();
  });

  it("does not offer removal for system assets", async () => {
    render(
      <MediaViewerProvider>
        <Trigger item={testMediaItems[1]!} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Open viewer" }));

    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });
});

it("uses native video fullscreen when element fullscreen is unavailable", () => {
  const { container } = render(<MediaVideo item={{ ...owned, kind: "video" }} />);
  const enter = vi.fn();
  Object.assign(container.querySelector("video")!, { webkitEnterFullscreen: enter });
  fireEvent.click(screen.getByLabelText("Fullscreen"));
  expect(enter).toHaveBeenCalledOnce();
});
