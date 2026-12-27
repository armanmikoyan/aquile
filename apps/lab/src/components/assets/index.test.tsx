import "@/test/setup/media";
import { Provider, useAtomValue } from "jotai";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";

const loadMediaPageMock = vi.hoisted(() => vi.fn());
const uploadAssetFileMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => ({ signedIn: true }));

vi.mock("@/lib/media/client", () => ({ loadMediaPage: loadMediaPageMock }));
vi.mock("@/components/assets/upload", () => ({ uploadAssetFile: uploadAssetFileMock }));
vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({
    user: authMock.signedIn ? { id: "user-1", email: "test@example.com" } : null,
    loading: false,
  }),
  useLoginHref: () => "/login",
}));

import { attachmentAtom } from "@/lib/generations/draft";
import { Assets } from ".";
import { AssetsSkeleton } from "./assets-skeleton";
import { routerMock, setSearchParams } from "@/test/mocks/navigation";

const assetItems = testMediaItems.slice(0, 6);
const visibleTiles = () => screen.getAllByRole("img");

async function chooseSource(label: string) {
  await userEvent.click(screen.getByRole("button", { name: /^Filter by source/ }));
  await userEvent.click(await screen.findByRole("menuitemradio", { name: new RegExp(`^${label}`) }));
}

const OriginalObserver = globalThis.IntersectionObserver;

class InViewObserver {
  constructor(callback: IntersectionObserverCallback) {
    callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }

  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

function AttachmentProbe() {
  const attachment = useAtomValue(attachmentAtom);

  return <span data-testid="attachment">{attachment?.asset?.id ?? ""}</span>;
}

describe("assets", () => {
  beforeEach(() => {
    authMock.signedIn = true;
    loadMediaPageMock.mockReset();
    uploadAssetFileMock.mockReset();
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
  });

  it("lists every asset", () => {
    render(<Assets assets={assetItems} />);

    expect(visibleTiles()).toHaveLength(assetItems.length);
  });

  it("appends older assets when the grid reaches the end", async () => {
    const older = testMediaItems[10]!;
    const result = { ok: true, items: [older], nextCursor: null };
    const page = Promise.withResolvers<typeof result>();
    loadMediaPageMock.mockReturnValueOnce(page.promise);
    globalThis.IntersectionObserver = InViewObserver as never;

    const { container } = render(<Assets assets={assetItems} initialCursor="cursor-1" />);

    await waitFor(() => expect(container.querySelector("[data-page-tile]")).not.toBeNull());
    expect(screen.queryByText(/Loading more/)).toBeNull();
    page.resolve(result);
    await waitFor(() => expect(screen.getByRole("img", { name: older.title })).toBeInTheDocument());
    expect(loadMediaPageMock).toHaveBeenCalledWith({ cursor: "cursor-1" });
    expect(visibleTiles()).toHaveLength(assetItems.length + 1);
    expect(container.querySelector("[data-page-tile]")).toBeNull();
  });

  it("keeps loaded assets and retries a failed cursor only on request", async () => {
    const older = testMediaItems[10]!;
    loadMediaPageMock
      .mockResolvedValueOnce({ ok: false, status: 503, message: "Unavailable" })
      .mockResolvedValueOnce({ ok: true, items: [older], nextCursor: "cursor-2" })
      .mockResolvedValueOnce({ ok: true, items: [], nextCursor: null });
    globalThis.IntersectionObserver = InViewObserver as never;

    const { container } = render(<Assets assets={assetItems} initialCursor="cursor-1" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more items.");
    expect(visibleTiles()).toHaveLength(assetItems.length);
    expect(loadMediaPageMock).toHaveBeenCalledTimes(1);

    await chooseSource("Uploaded");
    expect(container.querySelector("[data-assets-loading]")).toBeNull();
    expect(screen.queryByText("No assets in this filter")).not.toBeInTheDocument();
    await chooseSource("All");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("img", { name: older.title })).toBeInTheDocument();
    expect(loadMediaPageMock.mock.calls).toEqual([
      [{ cursor: "cursor-1" }],
      [{ cursor: "cursor-1" }],
      [{ cursor: "cursor-2" }],
    ]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("narrows the grid to generated or uploaded assets", async () => {
    const origins = assetItems.map((asset, index) => ({
      ...asset,
      origin: index % 2 === 0 ? ("generated" as const) : ("uploaded" as const),
    }));

    render(<Assets assets={origins} />);
    await chooseSource("Generated");

    const generated = origins.filter((asset) => asset.origin === "generated").length;
    expect(visibleTiles()).toHaveLength(generated);
    await userEvent.click(screen.getByRole("button", { name: /^Filter by source/ }));
    const selected = await screen.findByRole("menuitemradio", { name: /^Generated/, checked: true });
    expect(selected.lastElementChild?.previousElementSibling).toHaveTextContent(String(generated));
    expect(selected.lastElementChild).toHaveClass("text-brand", "ml-auto");
  });

  it("offers Recreate only for assets with a real prompt", () => {
    const asset = assetItems.find((item) => item.kind === "image")!;
    render(
      <Assets
        assets={[
          { ...asset, prompt: "sun & sea" },
          { ...asset, id: "upload", prompt: "image/png" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Recreate" })).toHaveAttribute("href", "/create/image?prompt=sun+%26+sea");
  });

  it("keeps the favorite button hidden until the media is ready", () => {
    const asset = assetItems.find((item) => item.kind === "image")!;
    const { container } = render(<Assets assets={[asset]} />);

    expect(container.querySelector("[data-media-skeleton]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Add to favorites" })).not.toBeInTheDocument();

    fireEvent.load(screen.getByRole("img", { name: asset.title }));

    expect(screen.getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();
  });

  it("keeps an asset loaded after leaving and returning to its filter", async () => {
    const origins = assetItems.map((asset, index) => ({
      ...asset,
      origin: index % 2 === 0 ? ("generated" as const) : ("uploaded" as const),
    }));
    const asset = origins.find((item) => item.origin === "generated")!;

    render(<Assets assets={origins} />);
    fireEvent.load(screen.getByRole("img", { name: asset.title }));

    const card = screen.getByRole("img", { name: asset.title }).closest(".group")!;
    expect(within(card as HTMLElement).getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();

    await chooseSource("Uploaded");
    expect(screen.queryByRole("img", { name: asset.title })).not.toBeInTheDocument();

    await chooseSource("Generated");
    const restored = screen.getByRole("img", { name: asset.title }).closest(".group")!;
    expect(within(restored as HTMLElement).getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();
  });

  it("keeps an asset loaded after the page unmounts and remounts", () => {
    const asset = assetItems.find((item) => item.kind === "image")!;
    const first = render(<Assets assets={[asset]} />);

    fireEvent.load(screen.getByRole("img", { name: asset.title }));
    expect(screen.getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();

    first.unmount();
    render(<Assets assets={[asset]} />);

    expect(screen.getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();
  });

  it("reveals the favorite button when the media cannot load", () => {
    const asset = assetItems.find((item) => item.kind === "image")!;

    render(<Assets assets={[asset]} />);
    fireEvent.error(screen.getByRole("img", { name: asset.title }));

    expect(screen.getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();
  });

  it("renders a matching loading skeleton", () => {
    const { container } = render(<AssetsSkeleton />);
    const wall = container.querySelector("[data-assets-skeleton]");

    expect(screen.getByRole("heading", { level: 1, name: "Assets" })).toBeInTheDocument();
    expect(screen.queryByText("Library")).not.toBeInTheDocument();
    expect(wall).toHaveAttribute("aria-hidden", "true");
  });

  it("points an empty assets page at upload and generation", () => {
    const trending = testMediaItems.filter((item) => item.kind === "video").slice(0, 3);
    render(<Assets assets={[]} trending={trending} />);

    expect(screen.getByText("No assets yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Generate a video/ })).toHaveAttribute("href", "/create/video");
    expect(screen.getByRole("link", { name: /Generate an image/ })).toHaveAttribute("href", "/create/image");

    expect(screen.getByText("Trending now")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Video" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").filter((link) => link.getAttribute("href")?.includes("prompt="))).toHaveLength(
      3,
    );
    expect(screen.getByText("Drop files here or click to upload")).toBeInTheDocument();
  });

  it("uploads selected files and adds them to the grid", async () => {
    const uploaded = {
      ...testMediaItems[1]!,
      id: "uploaded-1",
      title: "Uploaded Frame",
      origin: "uploaded" as const,
      uploadedAt: "2026-12-02T12:00:00.000Z",
    };
    const file = new File(["image"], "frame.png", { type: "image/png" });
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });

    const { container } = render(<Assets assets={[]} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    expect(input).toHaveAttribute("multiple");
    expect(input).toHaveAttribute("accept", expect.stringContaining("image/png"));

    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByRole("img", { name: uploaded.title })).toBeInTheDocument();
    expect(uploadAssetFileMock).toHaveBeenCalledWith(file);
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });

  it("uploads files dropped on the drop zone", async () => {
    const uploaded = {
      ...testMediaItems[1]!,
      id: "uploaded-2",
      title: "Dropped Frame",
      origin: "uploaded" as const,
    };
    const file = new File(["image"], "dropped.png", { type: "image/png" });
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });

    render(<Assets assets={[]} />);
    const zone = screen.getByText("Drop files here or click to upload").closest("label")!;
    const dataTransfer = { files: [file], types: ["Files"] };

    fireEvent.dragEnter(zone, { dataTransfer });
    fireEvent.dragOver(zone, { dataTransfer });
    fireEvent.drop(zone, { dataTransfer });

    expect(await screen.findByRole("img", { name: uploaded.title })).toBeInTheDocument();
    expect(uploadAssetFileMock).toHaveBeenCalledWith(file);
  });

  it("reports an upload failure", async () => {
    uploadAssetFileMock.mockResolvedValue({ ok: false, message: "Too large." });

    const { container } = render(<Assets assets={[]} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["image"], "huge.png", { type: "image/png" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Too large.");
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });

  it("sends signed-out uploaders to login", async () => {
    authMock.signedIn = false;
    const { container } = render(<Assets assets={[]} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["image"], "frame.png", { type: "image/png" })] },
    });

    expect(routerMock.push).toHaveBeenCalledWith("/login");
    expect(uploadAssetFileMock).not.toHaveBeenCalled();
  });

  it("picks an asset for the composer in picker mode", async () => {
    setSearchParams("?pick=1");
    const asset = assetItems[0]!;

    render(
      <Provider>
        <Assets assets={[asset]} />
        <AttachmentProbe />
      </Provider>,
    );

    expect(screen.getByText("Choose an image, video or audio clip to attach to your prompt.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to composer" })).toHaveAttribute("href", "/");

    await userEvent.click(screen.getByRole("button", { name: `Choose ${asset.title}` }));

    expect(routerMock.push).toHaveBeenCalledWith("/");
    expect(screen.getByTestId("attachment")).toHaveTextContent(asset.id);
  });

  it("only offers assets the selected model accepts in picker mode", () => {
    setSearchParams("?pick=1&kinds=image");
    const image = assetItems.find((asset) => asset.kind === "image")!;
    const video = assetItems.find((asset) => asset.kind === "video")!;

    render(<Assets assets={[image, video]} />);

    expect(screen.getByRole("button", { name: `Choose ${image.title}` })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: `Choose ${video.title}` })).not.toBeInTheDocument();
  });

  it("offers a way back when a filter hides every asset", async () => {
    render(<Assets assets={assetItems.map((asset) => ({ ...asset, origin: "generated" as const }))} />);

    await chooseSource("Uploaded");

    expect(screen.getByText("No assets in this filter")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show all assets" }));

    expect(screen.getAllByRole("img").length).toBeGreaterThan(0);
  });
});
