import { Provider } from "jotai";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testMediaItems, testModels } from "@/test/fixtures";
import { Studio } from ".";
import { StudioSkeleton } from "./studio-skeleton";
import type { GenerationMode, ModelOption } from "./types";
import { TooltipProvider } from "@/ui/tooltip";
import { fetchMock, setPathname, setSearchParams } from "~/vitest.setup";

const GENERATE_LABEL: Record<GenerationMode, RegExp> = {
  video: /^Generate video/,
  image: /^Generate image/,
  audio: /^Generate audio/,
};

async function renderStudio(mode: GenerationMode = "video", models = testModels, takes = testMediaItems.slice(0, 4)) {
  const view = render(
    <Provider>
      <TooltipProvider>
        <Studio initialMode={mode} models={models} takes={takes} assets={testMediaItems} balance={10.54} />
      </TooltipProvider>
    </Provider>,
  );

  await screen.findByRole("button", { name: GENERATE_LABEL[mode] });

  return view;
}

const priced = (amount: string) => (_: string, node: Element | null) =>
  node?.textContent === amount && Boolean(node?.classList.contains("tabular-nums"));

function imageTaskModels(): ModelOption[] {
  const base = testModels.find((model) => model.capabilities.modes.includes("image"));
  if (!base) throw new Error("Expected an image model fixture");
  const inpaintCapabilities = {
    ...base.capabilities,
    tasks: ["text_to_image" as const, "image_to_image" as const, "inpaint" as const],
    inputSlots: [
      { role: "reference_image" as const, kind: "image" as const, min: 1, max: 14 },
      { role: "mask_image" as const, kind: "image" as const, min: 1, max: 1 },
    ],
  };

  return [
    {
      ...base,
      id: "mdl_inpaint",
      slug: "inpaint-image",
      displayName: "Inpaint Image",
      capabilities: inpaintCapabilities,
    },
    {
      ...base,
      id: "mdl_inpaint_2",
      slug: "inpaint-image-2",
      displayName: "Inpaint Image 2",
      capabilities: inpaintCapabilities,
    },
    {
      ...base,
      id: "mdl_vector",
      slug: "vectorizer",
      displayName: "Vectorizer",
      capabilities: {
        ...base.capabilities,
        resolutions: ["Original"],
        durationsSeconds: [],
        aspectRatios: ["Original"],
        tasks: ["vectorize"],
        inputSlots: [{ role: "source_image", kind: "image", min: 1, max: 1 }],
      },
    },
  ];
}

afterEach(() => {
  setSearchParams("");
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

describe("studio", () => {
  it("opens in video mode", async () => {
    await renderStudio("video");
    expect(screen.getByText("Video Studio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.video })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Audio to Video" })).not.toBeInTheDocument();
  });

  it("opens in image mode", async () => {
    await renderStudio("image");
    expect(screen.getByText("Image Studio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.image })).toBeInTheDocument();
  });

  it("opens in audio mode", async () => {
    await renderStudio("audio");
    expect(screen.getByText("Audio Studio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.audio })).toBeInTheDocument();
    expect(screen.queryByText("Aspect ratio")).not.toBeInTheDocument();
    expect(screen.getByText("Format")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Text to Speech" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Music" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voice Change" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image to Audio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Video to Audio" })).not.toBeInTheDocument();
  });

  it("styles the active task with the moving brand tint", async () => {
    await renderStudio("video");

    const active = screen.getByRole("button", { name: "Create Video" });
    const group = screen.getByRole("group", { name: "Video Studio" });
    expect(active).toHaveClass("text-brand");
    expect(group.querySelectorAll('[data-slot="tab-indicator"]')).toHaveLength(1);
    expect(group.querySelector('[data-slot="tab-indicator"]')).toHaveClass("bg-brand/10");
  });

  it("copies the prompt from its copy control", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

    try {
      await renderStudio("video");
      await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "soft studio light");
      await userEvent.click(screen.getByRole("button", { name: "Copy prompt" }));

      expect(writeText).toHaveBeenCalledWith("soft studio light");
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    }
  });

  it("seeds the prompt from a shared hook", async () => {
    setSearchParams("prompt=A%20freediver%20descends%20through%20sunlight");
    await renderStudio("video");

    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("A freediver descends through sunlight");
  });

  it("opens the requested image task with a compatible model", async () => {
    setSearchParams("task=vectorize&model=inpaint-image");
    await renderStudio("image", imageTaskModels());

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Vectorize" })).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByRole("button", { name: "Vectorizer" })).toBeInTheDocument();
    expect(screen.getByText("Source image")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Prompt" })).not.toBeInTheDocument();
  });

  it("switches to a compatible model when choosing a task the current model cannot perform", async () => {
    await renderStudio("image", imageTaskModels());

    const vectorizeTab = screen.getByRole("button", { name: "Vectorize" });
    expect(vectorizeTab).toBeEnabled();
    await userEvent.click(vectorizeTab);

    await waitFor(() => expect(screen.getByRole("button", { name: "Vectorizer" })).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Vectorize" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "Vectorizer" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    const unavailableRows = within(dialog).getAllByRole("button", { name: /Inpaint Image/ });
    for (const row of unavailableRows) {
      expect(row).toBeDisabled();
      expect(within(row).getByText("Uncapable")).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("button", { name: /Vectorizer/ })).toBeEnabled();
    await userEvent.hover(unavailableRows[0]);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("This model can't perform Vectorize.");
  });

  it("hides aspect and resolution dropdowns when the model has no options", async () => {
    const vectorizer = imageTaskModels()[2];
    const noShapeOptions = {
      ...vectorizer,
      id: "mdl_no_shape",
      displayName: "No Shape Options",
      capabilities: {
        ...vectorizer.capabilities,
        tasks: ["text_to_image" as const],
        inputSlots: [],
        aspectRatios: [],
        resolutions: [],
      },
    };

    await renderStudio("image", [noShapeOptions]);

    expect(screen.queryByText("Aspect ratio")).not.toBeInTheDocument();
    expect(screen.queryByText("Resolution")).not.toBeInTheDocument();
  });

  it("hides the resolution dropdown when Original is the only option", async () => {
    const vectorizer = imageTaskModels()[2];
    const fixedOriginal = {
      ...vectorizer,
      id: "mdl_original",
      displayName: "Fixed Original",
      capabilities: {
        ...vectorizer.capabilities,
        tasks: ["upscale" as const],
        inputSlots: [{ role: "source_image" as const, kind: "image" as const, min: 1, max: 1 }],
      },
    };

    await renderStudio("image", [fixedOriginal]);

    expect(screen.queryByText("Resolution")).not.toBeInTheDocument();
  });

  it("renders a utility model without aspect ratios without crashing", async () => {
    const vectorizer = imageTaskModels()[2];
    const noAspect = {
      ...vectorizer,
      id: "mdl_no_aspect",
      displayName: "No Aspect Vectorizer",
      capabilities: { ...vectorizer.capabilities, aspectRatios: [] },
    };

    await renderStudio("image", [noAspect]);

    expect(screen.getByRole("button", { name: "No Aspect Vectorizer" })).toBeInTheDocument();
    expect(screen.getByText("Source image")).toBeInTheDocument();
  });

  it("keeps a requested model when it supports the requested inpaint task", async () => {
    setSearchParams("task=inpaint&model=inpaint-image-2&prompt=Replace%20the%20sky");
    await renderStudio("image", imageTaskModels());

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Inpaint" })).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByRole("button", { name: "Inpaint Image 2" })).toBeInTheDocument();
    expect(screen.getByText("Source image")).toBeInTheDocument();
    expect(screen.getByText("Mask image")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("Replace the sky");
  });

  it("offers video tasks instead of repeating the nav's modes", async () => {
    await renderStudio("video");

    expect(screen.getByRole("button", { name: "Create Video" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Edit Video" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Motion Control" })).toBeInTheDocument();

    const links = screen.queryAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).not.toContain("/create/video");
    expect(links).not.toContain("/create/image");
  });

  it("prices the generation instantly from the catalog", async () => {
    await renderStudio("video");
    expect((await screen.findAllByText(priced("$0.64"))).length).toBeGreaterThan(0);
  });

  it("lists the engine's models with their rates", async () => {
    await renderStudio("video");

    await userEvent.click(screen.getByRole("button", { name: "Aquile Motion 2" }));

    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));
    expect(within(dialog).getByRole("button", { name: /Seedance/ })).toHaveTextContent("$0.09/s");
    expect(within(dialog).queryByRole("button", { name: /Aquile Image 2/ })).not.toBeInTheDocument();
  });

  it("recalculates when the model changes", async () => {
    await renderStudio("video");

    await userEvent.click(screen.getByRole("button", { name: "Aquile Motion 2" }));

    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: /Seedance/ }));

    expect((await screen.findAllByText(priced("$0.45"))).length).toBeGreaterThan(0);
    expect(window.location.search).toBe("?task=text_to_video&model=seedance");
  });

  it("updates the task query param when switching studio tabs", async () => {
    await renderStudio("image", imageTaskModels());

    await userEvent.click(screen.getByRole("button", { name: "Vectorize" }));

    await waitFor(() => expect(window.location.search).toBe("?task=vectorize&model=vectorizer"));
  });

  it("fills and normalizes task and model query params from a model-only link", async () => {
    setSearchParams("model=seedance");
    await renderStudio("video");

    await waitFor(() => expect(window.location.search).toBe("?task=text_to_video&model=seedance"));
  });

  it("lists audio models with their rates", async () => {
    await renderStudio("audio");

    await userEvent.click(screen.getByRole("button", { name: "Aquile Voice" }));

    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    expect(within(dialog).getByRole("button", { name: /Aquile Score/ })).toHaveTextContent("$0.024/s");
    expect(within(dialog).queryByRole("button", { name: /Aquile Motion 2/ })).not.toBeInTheDocument();
  });

  it("says so when the models cannot load", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    render(
      <Provider>
        <TooltipProvider>
          <Studio initialMode="video" />
        </TooltipProvider>
      </Provider>,
    );

    expect(await screen.findByText("Models are unavailable")).toBeInTheDocument();
    expect(screen.getByText("Video Studio")).toBeInTheDocument();
  });

  it("shows the aspect ratio presets", async () => {
    await renderStudio("video");
    await userEvent.click(screen.getByRole("button", { name: /16:9/ }));
    expect(screen.getAllByText("Landscape").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Portrait").length).toBeGreaterThan(0);
  });

  it("lists every aspect ratio advertised by the model", async () => {
    const ratios = [
      "1:1",
      "16:9",
      "9:16",
      "4:3",
      "3:4",
      "3:2",
      "2:3",
      "21:9",
      "5:4",
      "4:5",
      "1:2",
      "4:1",
      "8:1",
      "1:4",
    ];
    const base = testModels.find((model) => model.capabilities.modes.includes("video"));
    if (!base) throw new Error("Expected a video model fixture");
    const custom: ModelOption = {
      ...base,
      id: "mdl_all_ratios",
      displayName: "All Ratios",
      capabilities: { ...base.capabilities, aspectRatios: ratios },
    };

    await renderStudio("video", [custom]);
    await userEvent.click(screen.getByRole("button", { name: /^16:9/ }));
    const menu = await screen.findByRole("menu");

    for (const ratio of ratios) expect(within(menu).getByText(ratio)).toBeInTheDocument();
  });

  it("gives each video task its own controls", async () => {
    await renderStudio("video");

    expect(screen.getByText("Reference images")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));

    expect(screen.getByText("Motion video")).toBeInTheDocument();
    expect(screen.getByText("Character image")).toBeInTheDocument();
    expect(screen.queryByText("Inputs")).not.toBeInTheDocument();
    expect(screen.queryByText(/Type @/)).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Prompt" })).not.toBeInTheDocument();
    expect(screen.queryByText("Aspect ratio")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("explains the selected task until a take is chosen", async () => {
    await renderStudio("video");

    expect(screen.getByText("Describe a shot and the model generates an original clip.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Play preview" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));

    expect(screen.getByText("Transfer motion from a short clip onto a character image.")).toBeInTheDocument();
    expect(screen.getByText("Add motion")).toBeInTheDocument();
    expect(screen.getByText("Add a character")).toBeInTheDocument();
    expect(screen.queryByText("Describe the shot")).not.toBeInTheDocument();
    expect(screen.queryByText("Describe a shot and the model generates an original clip.")).not.toBeInTheDocument();
  });

  it("uses motion-control clips that match its inputs", async () => {
    const { container } = await renderStudio("video");

    await userEvent.click(screen.getByRole("button", { name: "Motion Control" }));

    const clips = [...container.querySelectorAll("video")].map((video) => video.getAttribute("src"));
    expect(clips).toEqual(["/studio/guides/motion.mp4", "/studio/guides/character.mp4", "/studio/guides/generate.mp4"]);
  });

  it("switches between how it works and my generations", async () => {
    await renderStudio("video");

    const guideTab = screen.getByRole("tab", { name: /How it works/ });
    const tablist = screen.getByRole("tablist", { name: "Preview" });
    expect(tablist).toHaveClass("rounded-xl", "relative");
    expect(guideTab).toHaveAttribute("aria-selected", "true");
    expect(guideTab).toHaveClass("text-brand");
    expect(tablist.querySelectorAll('[data-slot="tab-indicator"]')).toHaveLength(1);
    expect(tablist.querySelector('[data-slot="tab-indicator"]')).toHaveClass("bg-brand/10");
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.getByText("Describe a shot and the model generates an original clip.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    const generationsTab = screen.getByRole("tab", { name: /My generations/ });
    expect(generationsTab).toHaveAttribute("aria-selected", "true");
    expect(generationsTab).toHaveClass("text-brand");
    expect(tablist.querySelectorAll('[data-slot="tab-indicator"]')).toHaveLength(1);
    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Describe a shot and the model generates an original clip.")).not.toBeInTheDocument();
  });

  it("shows an empty generations state", async () => {
    await renderStudio("video", testModels, []);

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
  });

  it("keeps old mock takes out of my generations", async () => {
    await renderStudio("video");

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
    expect(screen.queryByText("Recent takes")).not.toBeInTheDocument();
    expect(screen.queryByText("Motion Clip 01")).not.toBeInTheDocument();
  });

  it("has no back control in its header", async () => {
    await renderStudio("video");
    expect(screen.queryByRole("link", { name: "Back home" })).not.toBeInTheDocument();
  });

  it("does not sell credits", async () => {
    const { container } = await renderStudio("video");
    expect(container.textContent).not.toMatch(/credit/i);
  });
});

describe("studio skeleton", () => {
  it.each([
    {
      path: "/create/image",
      title: "Image Studio",
      generate: "Generate image",
      assets: false,
      references: false,
      duration: false,
      format: false,
    },
    {
      path: "/create/video",
      title: "Video Studio",
      generate: "Generate video",
      assets: true,
      references: true,
      duration: true,
      format: false,
    },
    {
      path: "/create/audio",
      title: "Audio Studio",
      generate: "Generate audio",
      assets: false,
      references: false,
      duration: true,
      format: true,
    },
  ])(
    "matches the $path chrome before the studio loads",
    ({ path, title, generate, assets, references, duration, format }) => {
      setPathname(path);
      render(<StudioSkeleton />);

      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText("Prompt")).toBeInTheDocument();
      expect(screen.queryByText("Assets") !== null).toBe(assets);
      expect(screen.queryByText(/Type @/) !== null).toBe(references);
      expect(screen.getByText(generate, { exact: false })).toBeInTheDocument();
      expect(screen.queryByText("Duration") !== null).toBe(duration);
      expect(screen.queryByText("Format") !== null).toBe(format);
      expect(screen.queryByText("Aspect ratio") !== null).toBe(!format);
    },
  );
});
