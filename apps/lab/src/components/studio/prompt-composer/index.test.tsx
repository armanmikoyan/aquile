import { Provider } from "jotai";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PromptComposer } from ".";
import { testMediaItems } from "@/test/fixtures/media";
import { testModels } from "@/test/fixtures/catalog";
import { TooltipProvider } from "@/ui/tooltip";
import { routerMock } from "@/test/mocks/navigation";

const uploadAssetFileMock = vi.hoisted(() => vi.fn());
const clipboardReadMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => ({ signedIn: true }));

vi.mock("@/components/assets/upload", () => ({ uploadAssetFile: uploadAssetFileMock }));
vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({
    user: authMock.signedIn ? { id: "user-1", email: "test@example.com" } : null,
    loading: false,
  }),
  useLoginHref: () => "/login",
}));

function renderComposer() {
  return render(
    <Provider>
      <TooltipProvider>
        <PromptComposer models={testModels} />
      </TooltipProvider>
    </Provider>,
  );
}

const prompt = () => screen.getByRole("textbox", { name: "Describe your generation" });
const uploaded = {
  ...testMediaItems[1]!,
  id: "uploaded-composer",
  title: "Image Upload",
  origin: "uploaded" as const,
};

beforeEach(() => {
  authMock.signedIn = true;
  uploadAssetFileMock.mockReset();
  clipboardReadMock.mockReset();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { read: clipboardReadMock } });
});

describe("home prompt composer", () => {
  it("starts in video mode on the first video model, without a price", async () => {
    renderComposer();
    expect(prompt()).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Aquile Motion 2" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Video" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("Estimated")).not.toBeInTheDocument();
  });

  it("switches modes from the compact menu without losing the prompt", async () => {
    renderComposer();
    await userEvent.type(prompt(), "Moonrise");
    await userEvent.click(screen.getByRole("button", { name: "Generation mode, Video" }));
    await userEvent.click(await screen.findByRole("button", { name: "Image" }));
    expect(prompt()).toHaveValue("Moonrise");
    expect(await screen.findByRole("button", { name: "Aquile Image 2" })).toBeInTheDocument();
  });

  it("switches to the first image model", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    expect(await screen.findByRole("button", { name: "Aquile Image 2" })).toBeInTheDocument();
  });

  it("takes a prompt to Studio for review", async () => {
    renderComposer();
    await userEvent.type(prompt(), "a lighthouse in fog");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(routerMock.push).toHaveBeenCalledWith("/create/video?model=aquile-motion-2");
  });

  it("does not show a keyboard shortcut badge", () => {
    const { container } = renderComposer();
    expect(container.textContent).not.toContain("⌘ ↵");
  });

  it("submits on cmd+enter from the textarea", async () => {
    renderComposer();
    await userEvent.type(prompt(), "a lighthouse in fog");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    expect(routerMock.push).toHaveBeenCalledWith("/create/video?model=aquile-motion-2");
  });

  it("routes image generations to the image studio", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    await userEvent.type(prompt(), "a soft ceramic form");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(routerMock.push).toHaveBeenCalledWith("/create/image?model=aquile-image-2");
  });

  it("routes audio generations to the audio studio", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Audio" }));
    expect(await screen.findByRole("button", { name: "Aquile Voice" })).toBeInTheDocument();
    await userEvent.type(prompt(), "a low synth drone");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(routerMock.push).toHaveBeenCalledWith("/create/audio?model=aquile-voice");
  });

  it("routes a still into a compatible image editing task", async () => {
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });
    const { container } = renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [new File(["image"], "frame.png", { type: "image/png" })] },
    });
    await screen.findByText("frame.png");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));
    expect(routerMock.push).toHaveBeenCalledWith("/create/image?task=image_to_image&model=aquile-image-2");
  });

  it("uploads a reference, shows it and clears it", async () => {
    const file = new File(["image"], "image.png", { type: "image/png" });
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(input).toHaveAttribute("accept", expect.stringContaining("image/png"));
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText("image.png")).toBeInTheDocument();
    expect(uploadAssetFileMock).toHaveBeenCalledWith(file);

    await userEvent.click(screen.getByRole("button", { name: "Remove attachment" }));

    expect(screen.queryByText("image.png")).not.toBeInTheDocument();
  });

  it("reports a failed upload and keeps it off the composer", async () => {
    uploadAssetFileMock.mockResolvedValue({ ok: false, message: "Too large." });
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["image"], "huge.png", { type: "image/png" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Too large.");
    expect(screen.queryByText("huge.png")).not.toBeInTheDocument();
  });

  it("rejects a file kind the model cannot use", async () => {
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["audio"], "voice.mp3", { type: "audio/mpeg" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("not supported by this model");
    expect(uploadAssetFileMock).not.toHaveBeenCalled();
  });

  it("pastes an image from the clipboard and uploads it as a reference", async () => {
    const blob = new Blob(["image"], { type: "image/png" });
    const getType = vi.fn(async () => blob);
    clipboardReadMock.mockResolvedValue([{ types: ["image/png"], getType }]);
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });
    renderComposer();

    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Paste from clipboard" }));

    expect(await screen.findByText("pasted-reference.png")).toBeInTheDocument();
    expect(getType).toHaveBeenCalledWith("image/png");
    expect(uploadAssetFileMock).toHaveBeenCalledWith(expect.any(File));
    expect(uploadAssetFileMock.mock.calls[0]?.[0]).toMatchObject({
      name: "pasted-reference.png",
      type: "image/png",
    });
  });

  it("explains when the clipboard has no usable media", async () => {
    clipboardReadMock.mockResolvedValue([{ types: ["text/plain"], getType: vi.fn() }]);
    renderComposer();

    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Paste from clipboard" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Copy an image or video first");
    expect(uploadAssetFileMock).not.toHaveBeenCalled();
  });

  it("links the attach menu to the asset picker", async () => {
    renderComposer();

    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));

    expect(screen.getByRole("menuitem", { name: "Choose from assets" })).toHaveAttribute(
      "href",
      "/assets?pick=1&kinds=image,video",
    );
  });

  it("hides attach controls for an audio model without inputs", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Audio" }));

    expect(screen.queryByRole("button", { name: "Attach reference" })).not.toBeInTheDocument();
  });

  it("keeps the estimate in dollars only", () => {
    const { container } = renderComposer();
    expect(container.textContent).not.toMatch(/credit/i);
  });
});
