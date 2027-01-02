import { inputsAtom, homePromptAtom, promptAtom } from "@/lib/generations/draft";
import { createStore, Provider } from "jotai";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PromptComposer } from ".";
import { testMediaItems } from "@/test/fixtures/media";
import { testModels } from "@/test/fixtures/catalog";
import { TooltipProvider } from "@/ui/tooltip";
import { routerMock } from "@/test/mocks/navigation";

vi.mock("@/lib/media/client", () => ({
  loadMediaPage: async () => ({ ok: true, ownerId: "user-1", items: testMediaItems, nextCursor: null }),
}));
const uploadAssetFileMock = vi.hoisted(() => vi.fn());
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
});

describe("home prompt composer", () => {
  it("keeps Studio text private until explicitly transferring a homepage draft", async () => {
    const store = createStore();
    store.set(promptAtom, "studio-only");
    render(
      <Provider store={store}>
        <TooltipProvider>
          <PromptComposer models={testModels} />
        </TooltipProvider>
      </Provider>,
    );
    expect(prompt()).toHaveValue("");
    fireEvent.change(prompt(), { target: { value: "new home draft" } });
    expect(store.get(promptAtom)).toBe("studio-only");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));
    expect(store.get(promptAtom)).toBe("new home draft");
    expect(store.get(homePromptAtom)).toBe("");
  });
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

    expect(routerMock.push).toHaveBeenCalledWith("/studio/video/generate?model=aquile-motion-2");
  });

  it("does not show a keyboard shortcut badge", () => {
    renderComposer();
    expect(document.body.textContent).not.toContain("⌘ ↵");
  });

  it("submits on cmd+enter from the textarea", async () => {
    renderComposer();
    await userEvent.type(prompt(), "a lighthouse in fog");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    expect(routerMock.push).toHaveBeenCalledWith("/studio/video/generate?model=aquile-motion-2");
  });

  it("routes image generations to the image studio", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    await userEvent.type(prompt(), "a soft ceramic form");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(routerMock.push).toHaveBeenCalledWith("/studio/image/generate?model=aquile-image-2");
  });

  it("routes audio generations to the audio studio", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Audio" }));
    expect(await screen.findByRole("button", { name: "Aquile Voice" })).toBeInTheDocument();
    await userEvent.type(prompt(), "a low synth drone");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));

    expect(routerMock.push).toHaveBeenCalledWith("/studio/audio/speech?model=aquile-voice");
  });

  it("routes a still into a compatible image editing task", async () => {
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["image"], "frame.png", { type: "image/png" })] },
    });
    await screen.findByText("frame.png");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));
    expect(routerMock.push).toHaveBeenCalledWith("/studio/image/edit?model=aquile-image-2");
  });

  it("uploads a reference, shows it and clears it", async () => {
    const file = new File(["image"], "image.png", { type: "image/png" });
    uploadAssetFileMock.mockResolvedValue({ ok: true, item: uploaded });
    renderComposer();
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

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
    renderComposer();
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["image"], "huge.png", { type: "image/png" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Too large.");
    expect(screen.queryByText("huge.png")).not.toBeInTheDocument();
  });

  it("rejects a file kind the model cannot use", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(["audio"], "voice.mp3", { type: "audio/mpeg" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("not supported by this model");
    expect(uploadAssetFileMock).not.toHaveBeenCalled();
  });

  it("mentions multiple thumbnails and passes their order to Studio", async () => {
    const store = createStore();
    render(
      <Provider store={store}>
        <TooltipProvider>
          <PromptComposer
            models={testModels.map((model) => ({
              ...model,
              capabilities: {
                ...model.capabilities,
                inputSlots: model.capabilities.inputSlots.map((slot) => ({ ...slot, max: Math.min(2, slot.max) })),
              },
            }))}
          />
        </TooltipProvider>
      </Provider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    for (const item of [testMediaItems[1]!, testMediaItems[3]!]) {
      await userEvent.click(await screen.findByRole("button", { name: item.title }));
    }
    expect(screen.getByRole("button", { name: testMediaItems[5]!.title })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getAllByRole("button", { name: "Remove attachment" })).toHaveLength(2);
    await userEvent.type(prompt(), "@");
    await userEvent.click(await screen.findByRole("option", { name: /@Image 2/ }));
    expect(prompt()).toHaveValue("@Image 2 ");
    await userEvent.click(screen.getByRole("button", { name: "Continue to Studio" }));
    expect(routerMock.push).toHaveBeenCalledWith("/studio/video/generate?model=aquile-motion-2");
    expect(store.get(inputsAtom)).toEqual(["02", "04"].map((assetId) => ({ assetId, role: "reference_image" })));
    expect(store.get(promptAtom)).toBe("@Image 2 ");
  });
  it("opens the shared picker from plus without navigating", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("button", { name: "Attach reference" }));
    expect(screen.getByRole("region", { name: "Add reference" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Uploaded" })).toBeInTheDocument();
    expect(screen.queryByText("Paste from clipboard")).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: testMediaItems[0]!.title }));
    expect(screen.getByText(testMediaItems[0]!.title)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Add reference" })).not.toBeInTheDocument();
  });
  it("hides attach controls for an audio model without inputs", async () => {
    renderComposer();
    await userEvent.click(screen.getByRole("tab", { name: "Audio" }));

    expect(screen.queryByRole("button", { name: "Attach reference" })).not.toBeInTheDocument();
  });

  it("keeps the estimate in dollars only", () => {
    renderComposer();
    expect(document.body.textContent).not.toMatch(/credit/i);
  });
});
