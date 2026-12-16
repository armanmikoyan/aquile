import { Provider } from "jotai";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testMediaItems, testModels } from "@/test/fixtures";
import { Studio } from ".";
import { StudioSkeleton } from "./studio-skeleton";
import type { GenerationMode } from "./types";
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe("studio", () => {
  it("opens in video mode", async () => {
    await renderStudio("video");
    expect(screen.getByText("Video Studio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GENERATE_LABEL.video })).toBeInTheDocument();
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
    expect(screen.getByRole("button", { name: "Create Audio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Transform Audio" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Image to Audio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Video to Audio" })).not.toBeInTheDocument();
  });

  it("seeds the prompt from a shared hook", async () => {
    setSearchParams("prompt=A%20freediver%20descends%20through%20sunlight");
    await renderStudio("video");

    expect(screen.getByRole("textbox", { name: "Prompt" })).toHaveValue("A freediver descends through sunlight");
  });

  it("offers video tasks instead of repeating the nav's modes", async () => {
    await renderStudio("video");

    expect(screen.getByRole("button", { name: "Create Video" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Edit Video" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Motion Control" })).toBeInTheDocument();

    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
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
    expect(screen.getByText("Landscape")).toBeInTheDocument();
    expect(screen.getByText("Portrait")).toBeInTheDocument();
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

    expect(screen.getByRole("tab", { name: /How it works/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.getByText("Describe a shot and the model generates an original clip.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(screen.getByRole("tab", { name: /My generations/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Nothing rendered yet")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Output/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Describe a shot and the model generates an original clip.")).not.toBeInTheDocument();
  });

  it("shows an empty generations state", async () => {
    await renderStudio("video", testModels, []);

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(screen.getByText("Nothing rendered yet")).toBeInTheDocument();
  });

  it("keeps old mock takes out of my generations", async () => {
    await renderStudio("video");

    await userEvent.click(screen.getByRole("tab", { name: /My generations/ }));

    expect(screen.queryByText("Recent takes")).not.toBeInTheDocument();
    expect(screen.queryByText("Motion Clip 01")).not.toBeInTheDocument();
    expect(screen.getByText("Nothing rendered yet")).toBeInTheDocument();
  });

  it("returns home from its back control", async () => {
    await renderStudio("video");
    expect(screen.getByRole("link", { name: "Back home" })).toHaveAttribute("href", "/");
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
