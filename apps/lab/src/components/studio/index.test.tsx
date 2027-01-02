import { StudioSkeleton } from "./studio-skeleton";
import "@/test/setup/media";
import "@/test/mocks/session";
import { Provider, createStore } from "jotai";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { testModels } from "@/test/fixtures/catalog";
import { Studio } from ".";
import { StudioRoute } from "./studio-route";
import { studioModels } from "@/lib/catalog/snapshot";
import { shellChromeAtom } from "@/components/shell/state";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { TooltipProvider } from "@/ui/tooltip";
import { fetchMock } from "@/test/mocks/fetch";
import { setPathname, setSearchParams } from "@/test/mocks/navigation";

const GENERATE_LABEL: Record<GenerationMode, RegExp> = {
  video: /^Generate video/,
  image: /^Generate image/,
  audio: /^Generate audio/,
};

async function renderStudio(
  mode: GenerationMode = "video",
  models: ModelOption[] = testModels,
  takes = testMediaItems.slice(0, 4),
) {
  const view = render(
    <Provider>
      <TooltipProvider>
        <Studio initialMode={mode} models={models} takes={takes} assets={testMediaItems} />
      </TooltipProvider>
    </Provider>,
  );

  await screen.findByRole("button", { name: GENERATE_LABEL[mode] });

  return view;
}

const priced = (amount: string) => (_: string, node: Element | null) =>
  node?.textContent === amount && Boolean(node?.classList.contains("tabular-nums"));

async function selectTask(label: string) {
  const group = screen.getByRole("group", { name: /Studio$/ });
  await userEvent.click(within(group).getByRole("button"));
  await userEvent.click(await screen.findByRole("menuitemradio", { name: label }));
}

function imageTaskModels(): ModelOption[] {
  const base = testModels.find((model) => model.capabilities.modes.includes("image"));
  if (!base) throw new Error("Expected an image model fixture");
  const textOnly: ModelOption = {
    ...base,
    id: "mdl_text_only",
    slug: "text-only-image",
    displayName: "Text Only Image",
    capabilities: {
      ...base.capabilities,
      tasks: ["text_to_image"],
      inputSlots: [],
    },
  };

  return [textOnly, base];
}

function mockAvailability(slugs: string[] | null) {
  const previous = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation(async (input, init) => {
    if (String(input) !== "/api/models/availability") return previous(input, init);
    return slugs ? Response.json({ slugs }) : new Promise<Response>(() => {});
  });
}
beforeEach(() => mockAvailability([...testModels, ...studioModels].map((m) => m.slug)));
afterEach(() => {
  setSearchParams("");
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

describe("studio", () => {
  it("blocks generation when the selected model has gone offline", async () => {
    mockAvailability([]);
    await renderStudio();
    expect(await screen.findByText(/temporarily unavailable/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.video })).toBeDisabled();
  });
  it("opens in video mode", async () => {
    await renderStudio("video");
    expect(screen.getByRole("group", { name: "Video Studio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.video })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Audio to Video" })).not.toBeInTheDocument();
  });

  it("opens in image mode", async () => {
    await renderStudio("image");
    expect(screen.getByRole("group", { name: "Image Studio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.image })).toBeInTheDocument();
  });

  it("opens in audio mode", async () => {
    await renderStudio("audio");
    const group = screen.getByRole("group", { name: "Audio Studio" });
    expect(group).toHaveTextContent("Text to Speech");
    expect(screen.getByRole("button", { name: GENERATE_LABEL.audio })).toBeInTheDocument();
    expect(screen.queryByText("Aspect ratio")).not.toBeInTheDocument();
    expect(screen.getByText("Format", { selector: "p" })).toBeInTheDocument();

    await userEvent.click(within(group).getByRole("button"));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: "Text to Speech" })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByRole("menuitemradio", { name: "Create Music" })).toBeInTheDocument();
    expect(within(menu).queryByRole("menuitemradio", { name: "Voice Change" })).not.toBeInTheDocument();
    expect(within(menu).queryByRole("menuitemradio", { name: "Image to Audio" })).not.toBeInTheDocument();
    expect(within(menu).queryByRole("menuitemradio", { name: "Video to Audio" })).not.toBeInTheDocument();
  });

  it("selects the feature from a dropdown", async () => {
    await renderStudio("video");

    const group = screen.getByRole("group", { name: "Video Studio" });
    const trigger = within(group).getByRole("button", { name: "Generate Video" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);

    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: "Generate Video" })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByRole("menuitemradio", { name: "Edit Video" })).toBeEnabled();
    expect(group.querySelector('[data-slot="tab-indicator"]')).toBeNull();
  });

  it("starts with mobile controls closed and preserves the draft when toggled", async () => {
    await renderStudio("video");
    const toggle = screen.getByRole("button", { name: "Open settings" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!);
    const field = screen.getByRole("textbox", { name: "Prompt" });
    expect(panel).toContainElement(field);
    expect(panel).toContainElement(screen.getByRole("button", { name: "Studio settings" }));
    expect(panel).toContainElement(screen.getByRole("button", { name: GENERATE_LABEL.video }));
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle.parentElement?.className).not.toContain("max-lg:translate-y-");
    await userEvent.type(field, "Snow");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Open settings");
    expect(toggle.parentElement?.className).toContain("max-lg:translate-y-");
    await userEvent.click(toggle);
    expect(field).toHaveValue("Snow");
  });

  it("seeds the prompt from a shared hook", async () => {
    setSearchParams("prompt=A%20freediver%20descends%20through%20sunlight");
    await renderStudio("video");

    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("A freediver descends through sunlight");
  });

  it("opens the requested image task with a compatible model", async () => {
    setPathname("/studio/image/edit");
    setSearchParams("model=text-only-image");
    await renderStudio("image", imageTaskModels());

    await waitFor(() =>
      expect(
        within(screen.getByRole("group", { name: "Image Studio" })).getByRole("button", { name: "Edit Image" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Aquile Image 2" })).toBeInTheDocument();
    expect(screen.getByText("Original image and references")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toBeInTheDocument();
  });

  it("switches to a compatible model when choosing a task the current model cannot perform", async () => {
    await renderStudio("image", imageTaskModels());

    await selectTask("Edit Image");

    await waitFor(() => expect(screen.getByRole("button", { name: "Aquile Image 2" })).toBeInTheDocument());
    expect(
      within(screen.getByRole("group", { name: "Image Studio" })).getByRole("button", { name: "Edit Image" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Aquile Image 2" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    const unavailableRows = within(dialog).getAllByRole("button", { name: /Text Only Image/ });
    for (const row of unavailableRows) {
      expect(row).toBeDisabled();
      expect(within(row).queryByText("Uncapable")).not.toBeInTheDocument();
    }
    expect(within(dialog).getByRole("button", { name: /Aquile Image 2/ })).toBeEnabled();
    await userEvent.hover(unavailableRows[0]);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("This model can't perform Edit Image.");
  });

  it("hides aspect and resolution dropdowns when the model has no options", async () => {
    const base = imageTaskModels()[1];
    const noShapeOptions = {
      ...base,
      id: "mdl_no_shape",
      displayName: "No Shape Options",
      capabilities: {
        ...base.capabilities,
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
    const base = imageTaskModels()[1];
    const fixedOriginal = {
      ...base,
      id: "mdl_original",
      displayName: "Fixed Original",
      capabilities: {
        ...base.capabilities,
        tasks: ["text_to_image" as const],
        inputSlots: [],
        resolutions: ["Original"],
      },
    };

    await renderStudio("image", [fixedOriginal]);

    expect(screen.queryByText("Resolution")).not.toBeInTheDocument();
  });

  it("renders a task model without aspect ratios without crashing", async () => {
    const base = imageTaskModels()[1];
    const noAspect = {
      ...base,
      id: "mdl_no_aspect",
      displayName: "No Aspect Image",
      capabilities: { ...base.capabilities, tasks: ["image_to_image" as const], aspectRatios: [] },
    };

    await renderStudio("image", [noAspect]);

    expect(screen.getByRole("button", { name: "No Aspect Image" })).toBeInTheDocument();
    expect(screen.getByText("Original image and references")).toBeInTheDocument();
  });

  it("keeps a requested model when it supports the requested image task", async () => {
    setPathname("/studio/image/edit");
    setSearchParams("model=aquile-image-2&prompt=Replace%20the%20sky");
    await renderStudio("image", imageTaskModels());

    await waitFor(() =>
      expect(
        within(screen.getByRole("group", { name: "Image Studio" })).getByRole("button", { name: "Edit Image" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Aquile Image 2" })).toBeInTheDocument();
    expect(screen.getByText("Original image and references")).toBeInTheDocument();
    expect(screen.getByText("1–9 images. Guide the edit")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("Replace the sky");
  });

  it("offers video tasks instead of repeating the nav's modes", async () => {
    await renderStudio("video");

    const group = screen.getByRole("group", { name: "Video Studio" });
    expect(within(group).getByRole("button", { name: "Generate Video" })).toHaveAttribute("aria-haspopup", "menu");
    await userEvent.click(within(group).getByRole("button"));

    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: "Generate Video" })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByRole("menuitemradio", { name: "Edit Video" })).toBeInTheDocument();
    for (const name of ["First & Last Frame", "Reference Image", "Image to Video"]) {
      expect(within(menu).queryByRole("menuitemradio", { name })).not.toBeInTheDocument();
    }
    expect(within(menu).queryByRole("menuitemradio", { name: "Motion Control" })).not.toBeInTheDocument();

    const links = screen.queryAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).not.toContain("/studio/video");
    expect(links).not.toContain("/studio/image");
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
    expect(window.location.pathname + window.location.search).toBe("/studio/video/generate?model=seedance");
  });

  it("updates the task query param when switching studio tabs", async () => {
    await renderStudio("image", imageTaskModels());

    await selectTask("Edit Image");

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe("/studio/image/edit?model=aquile-image-2"),
    );
  });

  it("fills and normalizes task and model query params from a model-only link", async () => {
    setSearchParams("model=seedance");
    await renderStudio("video");

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe("/studio/video/generate?model=seedance"),
    );
  });

  it("applies the requested model and resolution from a pricing link", async () => {
    setSearchParams("model=aquile-motion-2&resolution=720p");
    window.history.replaceState(null, "", "/studio/video?model=aquile-motion-2&resolution=720p");
    await renderStudio("video");

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        "/studio/video/generate?model=aquile-motion-2&resolution=720p",
      ),
    );
    expect(screen.getByRole("button", { name: "720p" })).toBeInTheDocument();
  });

  it("updates the resolution query param when the resolution changes", async () => {
    setSearchParams("model=aquile-motion-2&resolution=720p");
    window.history.replaceState(null, "", "/studio/video?model=aquile-motion-2&resolution=720p");
    await renderStudio("video");

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        "/studio/video/generate?model=aquile-motion-2&resolution=720p",
      ),
    );
    await userEvent.click(screen.getByRole("button", { name: "720p" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "1080p" }));

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        "/studio/video/generate?model=aquile-motion-2&resolution=1080p",
      ),
    );
  });

  it("selects the task an audio model supports from a model-only link", async () => {
    setSearchParams("model=aquile-score");
    await renderStudio("audio");

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe("/studio/audio/music?model=aquile-score"),
    );
    expect(
      within(screen.getByRole("group", { name: "Audio Studio" })).getByRole("button", { name: "Create Music" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aquile Score" })).toBeInTheDocument();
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

  it("shows reference images above the frame controls without a tab switch", async () => {
    await renderStudio("video");
    expect(screen.queryByRole("tablist", { name: "Video image inputs" })).toBeNull();
    const buttons = screen.getAllByRole("button", { name: /^Add reference:/ });
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Add reference: Reference images",
      "Add reference: First frame",
      "Add reference: Last frame",
    ]);
    for (const button of buttons) expect(button).toBeEnabled();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveAttribute("aria-required", "true");
    expect(screen.getByText("Aspect ratio")).toBeInTheDocument();
  });

  it("only offers frame roles the selected model supports", async () => {
    const model = testModels[0]!;
    await renderStudio("video", [
      { ...model, capabilities: { ...model.capabilities, tasks: ["text_to_video", "image_to_video"] } },
    ]);
    expect(screen.queryByRole("tablist", { name: "Video image inputs" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add reference: First frame" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add reference: Last frame" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add reference: Reference images" })).toBeNull();
  });

  it("explains the selected task until a take is chosen", async () => {
    await renderStudio("video");

    expect(screen.getByText(/Describe the scene and motion in your prompt/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Play preview" })).not.toBeInTheDocument();

    await selectTask("Edit Video");

    expect(screen.getByText("Transform or restyle an existing clip.")).toBeInTheDocument();
    expect(screen.getByText("Choose a clip")).toBeInTheDocument();
    expect(screen.getByText("Describe the edit")).toBeInTheDocument();
    expect(screen.queryByText("Describe the shot")).not.toBeInTheDocument();
    expect(screen.queryByText(/Describe the scene and motion in your prompt/)).not.toBeInTheDocument();
  });

  it("uses guide clips that match the task's steps", async () => {
    const { container } = await renderStudio("video");

    await selectTask("Edit Video");

    const clips = [...container.querySelectorAll("video")].map((video) => video.getAttribute("src"));
    expect(clips).toEqual([
      "/studio/guides/references.mp4",
      "/studio/guides/prompt.mp4",
      "/studio/guides/generate.mp4",
    ]);
  });

  it("switches between how it works and my generations", async () => {
    await renderStudio("video");

    const guideTab = screen.getByRole("tab", { name: /How it works/ });
    const tablist = screen.getByRole("tablist", { name: "Preview" });
    expect(tablist).toHaveClass("rounded-xl", "relative");
    expect(guideTab).toHaveAttribute("aria-selected", "true");
    expect(guideTab).toHaveClass("text-foreground");
    expect(tablist.querySelectorAll('[data-slot="tab-indicator"]')).toHaveLength(1);
    expect(tablist.querySelector('[data-slot="tab-indicator"]')).toHaveClass("bg-surface-hover");
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Describe the scene and motion in your prompt/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    const generationsTab = screen.getByRole("tab", { name: /My generations/ });
    expect(generationsTab).toHaveAttribute("aria-selected", "true");
    expect(generationsTab).toHaveClass("text-foreground");
    expect(tablist.querySelectorAll('[data-slot="tab-indicator"]')).toHaveLength(1);
    expect(await screen.findByText("Nothing rendered yet")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Describe the scene and motion in your prompt/)).not.toBeInTheDocument();
  });

  it("returns from empty generations to the draft without submitting", async () => {
    await renderStudio("video", testModels, []);
    const prompt = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(prompt, "City lights");

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(await screen.findByRole("heading", { name: "Nothing rendered yet" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to creation" }));
    await waitFor(() => expect(prompt).toHaveFocus());
    expect(prompt).toHaveValue("City lights");
    expect(screen.getByRole("tab", { name: /How it works/ })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps my generations open when changing feature tab", async () => {
    await renderStudio("video");

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));
    await screen.findByText("Nothing rendered yet");

    await selectTask("Edit Video");

    expect(screen.getByRole("tab", { name: /My generations/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Nothing rendered yet")).toBeInTheDocument();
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

describe("static Studio controls", () => {
  it.each([
    {
      path: "/studio/image",
      title: "Image Studio",
      generate: "Generate image",
      assets: true,
      references: true,
      duration: false,
      format: false,
    },
    {
      path: "/studio/video",
      title: "Video Studio",
      generate: "Generate video",
      assets: true,
      references: true,
      duration: true,
      format: false,
    },
    {
      path: "/studio/audio",
      title: "Audio Studio",
      generate: "Generate audio",
      assets: false,
      references: false,
      duration: false,
      format: true,
    },
  ])(
    "renders usable $path options before the live catalog and history resolve",
    ({ path, title, generate, assets, references, duration, format }) => {
      mockAvailability(null);
      setPathname(path);
      const store = createStore();
      store.set(shellChromeAtom, new Promise(() => {}));
      const mode = path.split("/")[2] as GenerationMode;
      render(
        <Provider store={store}>
          <TooltipProvider>
            <StudioRoute mode={mode} initialModels={studioModels} historyPromise={new Promise(() => {})} />
          </TooltipProvider>
        </Provider>,
      );
      expect(
        screen.getByRole("button", { name: mode === "image" ? "1K" : mode === "video" ? "1080p" : "MP3" }),
      ).toBeEnabled();
      if (!format) expect(screen.getByRole("button", { name: "16:9" })).toBeEnabled();

      expect(screen.getByRole("group", { name: title })).toBeInTheDocument();
      expect(screen.getByText("Prompt")).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: "Assets" }) !== null).toBe(assets);
      expect(Boolean(screen.getByRole("textbox").getAttribute("placeholder")?.includes("Type @"))).toBe(references);
      const button = screen.getByText(generate, { selector: "button", exact: false });
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent("Calculating price");
      expect(button.querySelector(".skeleton-pulse")).not.toBeNull();
      expect(screen.queryByText("Duration", { selector: "p" }) !== null).toBe(duration);
      expect(screen.queryByText("Format", { selector: "p" }) !== null).toBe(format);
      expect(screen.queryByText("Aspect ratio") !== null).toBe(!format);
    },
  );
});
it("lets users switch preview tabs while Studio resolves the requested task", async () => {
  const { container } = render(
    <Provider>
      <TooltipProvider>
        <StudioSkeleton mode="image" models={studioModels} />
      </TooltipProvider>
    </Provider>,
  );
  expect(screen.getAllByText("Model")[0]).toBeInTheDocument();
  expect(screen.getAllByText("Aspect ratio")[0]).toBeInTheDocument();
  expect(screen.queryByText("Duration", { selector: "p" })).toBeNull();
  expect(screen.getByRole("tab", { name: "How it works" })).toHaveAttribute("aria-selected", "true");
  await userEvent.click(screen.getByRole("tab", { name: "My generations" }));
  expect(screen.getByText("All generations")).toBeInTheDocument();
  expect(container.querySelector("[data-generation-skeleton]")).not.toBeNull();
});

describe("Studio workflow inputs", () => {
  it("keeps Character Swap inside Edit with empty instructions", async () => {
    setPathname("/studio/video/edit");
    setSearchParams("preset=character-swap&prompt=old");
    await renderStudio("video", studioModels);
    expect(screen.getByRole("button", { name: "Edit Video" })).toBeInTheDocument();
    expect(screen.getByText("Your character")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
  it("asks for speech and a video instead of a prompt for Lip Sync", async () => {
    setPathname("/studio/video/edit");
    setSearchParams("preset=lip-sync");
    await renderStudio("video", studioModels);
    expect(screen.getByText("Audio track")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
  it("allows the motion orientation to be selected", async () => {
    setPathname("/studio/video/generate");
    setSearchParams("preset=motion-control");
    await renderStudio("video", studioModels);
    expect(screen.getByText("Character image")).toBeInTheDocument();
    expect(screen.getByText("Match orientation to")).toHaveClass("field-label");
    expect(screen.getByText("Keep original sound")).toHaveClass("field-label");
    expect(screen.getByText("1 video. Movement to follow")).toHaveClass("supporting-label");
  });
});
