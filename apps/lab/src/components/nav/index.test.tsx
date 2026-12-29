import { markNotificationReadMock } from "@/test/mocks/notifications";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { testNotifications } from "@/test/fixtures/account";
import { catalogSnapshot } from "@/lib/catalog/snapshot";
import { testOfferings } from "@/test/fixtures/catalog";
import { useSessionUser } from "@/components/auth/hooks";
import { TopNav } from ".";
import { MegaMenuModels } from "./mega-menu-models";
import { MEGA_MENUS } from "./constants";
import { menuFeaturesFromOfferings, menuModelsFromOfferings } from "./models";
import type { SerializedMegaMenu } from "./types";
import { TooltipProvider } from "@/ui/tooltip";

vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: vi.fn(() => ({ user: null, loading: false })),
}));

function menusFromOfferings(offerings = testOfferings): SerializedMegaMenu[] {
  return MEGA_MENUS.map((menu) => ({
    ...menu,
    features: menuFeaturesFromOfferings(offerings, menu.key),
    models: menuModelsFromOfferings(offerings, menu.key),
    previews: [],
  }));
}

function menusWithImageModels(count = 7) {
  const base = testOfferings[2]!;
  const offerings = Array.from({ length: count }, (_, index) => ({
    ...base,
    model: {
      ...base.model,
      id: `image-model-${index + 1}`,
      slug: `image-model-${index + 1}`,
      name: `Image Model ${index + 1}`,
    },
  }));

  return menusFromOfferings(offerings);
}

function renderTopNav(onOpenMenu = vi.fn(), menus = menusFromOfferings()) {
  const utils = render(
    <TooltipProvider>
      <TopNav onOpenMenu={onOpenMenu} menus={menus} notifications={testNotifications} />
    </TooltipProvider>,
  );
  return { ...utils, onOpenMenu };
}

describe("top nav", () => {
  it("reserves individual rows and previews only while the catalog is pending", () => {
    const menus = menusFromOfferings([]);
    const open = () => fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);
    const pending = renderTopNav(
      vi.fn(),
      menus.map((menu) => ({ ...menu, pending: true })),
    );
    open();
    expect(document.querySelectorAll('[aria-hidden="false"][aria-busy="true"] .skeleton-pulse').length).toBeGreaterThan(
      4,
    );
    pending.unmount();
    renderTopNav(vi.fn(), menus);
    open();
    expect(document.querySelector('[aria-hidden="false"] .skeleton-pulse')).toBeNull();
  });

  it("is the brand entry point", () => {
    renderTopNav();
    expect(screen.getByRole("link", { name: "Aquile.ai home" })).toHaveAttribute("href", "/");
  });

  it("exposes the creative tool menus on desktop", () => {
    renderTopNav();
    for (const label of ["Image", "Video", "Audio"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
  });

  it("keeps the audio menu the same width as the other menus", () => {
    renderTopNav();
    const header = screen.getByRole("banner");
    const audio = screen.getByRole("link", { name: "Audio" }).parentElement as HTMLElement;
    const rect = (left: number, width: number): DOMRect => ({
      x: left,
      y: 0,
      width,
      height: 48,
      top: 0,
      right: left + width,
      bottom: 48,
      left,
      toJSON: () => ({}),
    });
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue(rect(0, 1200));
    vi.spyOn(audio, "getBoundingClientRect").mockReturnValue(rect(180, 60));

    fireEvent.mouseEnter(audio);
    const panel = screen.getByRole("banner").querySelector(".menu-enter")?.parentElement as HTMLElement;
    expect(panel).toHaveStyle({ width: "840px", left: "8px" });
  });

  it("opens the info panel for a tool on hover", () => {
    renderTopNav();
    const image = screen.getByRole("link", { name: "Image" });
    fireEvent.mouseEnter(image.parentElement as HTMLElement);

    expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();
  });

  it("pairs Image Studio defaults with the matching feature links", () => {
    renderTopNav(vi.fn(), menusFromOfferings(catalogSnapshot));
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement!);
    for (const [name, image] of [
      ["Generate Image", "astronaut"],
      ["Edit Image", "orbital"],
      ["Upscale", "portrait-hd"],
    ]) {
      const card = screen.getByRole("link", { name: "Open " + name + " preview" });
      expect(card).toHaveAttribute("href", screen.getByRole("link", { name }).getAttribute("href"));
      expect(card.querySelector("img")?.src).toContain(image + ".webp");
      expect(card.querySelector("button, input")).toBeNull();
      if (image === "astronaut") expect(card.querySelectorAll("img")).toHaveLength(3);
      else expect(card.querySelectorAll("img").length).toBeGreaterThan(1);
    }
  });

  it("matches video cards to available features and shows the compact Generate Video guide", () => {
    const menus = menusFromOfferings().map((menu) => ({
      ...menu,
      previews: [testMediaItems[0]],
    }));

    render(
      <TooltipProvider>
        <TopNav onOpenMenu={vi.fn()} menus={menus} />
      </TooltipProvider>,
    );
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Video" }).parentElement as HTMLElement);

    const features = menus.find((menu) => menu.key === "video")!.features;
    expect(screen.getAllByRole("link", { name: /^Open .* preview$/ })).toHaveLength(features.length);
    const card = screen.getByRole("link", { name: "Open Generate Video preview" });
    expect(card.querySelector("video")).toHaveAttribute("src", "/studio/guides/bridge-duel.mp4?v=original");
    expect(card.querySelectorAll("img")).toHaveLength(3);
    const edit = screen.getByRole("link", { name: "Open Edit Video preview" });
    expect(edit.querySelectorAll("img")).toHaveLength(0);
  });

  it("lists studio features beside the models for that studio", () => {
    renderTopNav();
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);

    expect(screen.getAllByText("Models").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Aquile Image 2/ })).toHaveAttribute(
      "href",
      "/create/image?model=aquile-image-2",
    );

    fireEvent.mouseEnter(screen.getByRole("link", { name: "Video" }).parentElement as HTMLElement);
    expect(screen.getByRole("link", { name: /Aquile Motion 2/ })).toHaveAttribute(
      "href",
      "/create/video?model=aquile-motion-2",
    );
  });

  it("starts with five models and expands the rest from More", async () => {
    const menus = menusWithImageModels();

    render(
      <TooltipProvider>
        <TopNav onOpenMenu={vi.fn()} menus={menus} />
      </TooltipProvider>,
    );
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);

    expect(screen.queryByRole("link", { name: /Image Model 6/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "More models" }));

    expect(screen.getByRole("link", { name: /Image Model 6/ })).toHaveAttribute(
      "href",
      "/create/image?model=image-model-6",
    );
    expect(screen.getByRole("button", { name: "Less models" })).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(screen.getByRole("button", { name: "Less models" }));
    expect(screen.queryByRole("link", { name: /Image Model 6/ })).not.toBeInTheDocument();
  });

  it("lists audio models without a coming soon badge", () => {
    renderTopNav();
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Audio" }).parentElement as HTMLElement);

    expect(screen.queryByText("Soon")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Aquile Voice/ })).toHaveAttribute(
      "href",
      "/create/audio?model=aquile-voice",
    );
    const score = screen.getByRole("link", { name: /Aquile Score/ });
    expect(score.querySelector("svg")).toHaveClass("group-hover:scale-115", "group-hover:text-brand-secondary");
    const preview = screen
      .getAllByRole("link", { name: /Text to Speech/ })
      .find((link) => link.querySelector(".audio-wave-bar"));
    expect(preview?.parentElement).toHaveClass("grid-cols-2", "gap-3");
    expect(preview?.firstElementChild).toHaveClass("mega-preview-media");
    expect(screen.queryByRole("link", { name: /Image to Audio/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Video to Audio/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Create Music/ })[0]).toHaveAttribute(
      "href",
      "/create/audio?task=text_to_music&model=aquile-score",
    );
    expect(screen.queryByRole("link", { name: /Voice Change/ })).not.toBeInTheDocument();
  });

  it("only holds the vertical band open after Less", () => {
    vi.useFakeTimers();
    try {
      renderTopNav(vi.fn(), menusWithImageModels());
      const image = screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement;
      fireEvent.mouseEnter(image);
      expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();

      const header = screen.getByRole("banner");
      fireEvent.mouseLeave(header, { clientX: 8 });
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByRole("link", { name: "Generate Image" })).not.toBeInTheDocument();

      fireEvent.mouseEnter(image);
      expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "More models" }));
      fireEvent.click(screen.getByRole("button", { name: "Less models" }));

      fireEvent.mouseLeave(header, { clientX: 8 });
      act(() => vi.advanceTimersByTime(200));
      expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();

      fireEvent.mouseLeave(header, { clientX: 0 });
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByRole("link", { name: "Generate Image" })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("closes when leaving the held band to the left of the header-relative panel", () => {
    vi.useFakeTimers();
    try {
      renderTopNav(vi.fn(), menusWithImageModels());
      const header = screen.getByRole("banner");
      const image = screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement;
      const rect = (left: number, width: number): DOMRect => ({
        x: left,
        y: 0,
        width,
        height: 48,
        top: 0,
        right: left + width,
        bottom: 48,
        left,
        toJSON: () => ({}),
      });

      vi.spyOn(header, "getBoundingClientRect").mockReturnValue(rect(57, 1000));
      vi.spyOn(image, "getBoundingClientRect").mockReturnValue(rect(137, 60));

      fireEvent.mouseEnter(image);
      fireEvent.click(screen.getByRole("button", { name: "More models" }));
      fireEvent.click(screen.getByRole("button", { name: "Less models" }));

      fireEvent.mouseLeave(header, { clientX: 100 });
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByRole("link", { name: "Generate Image" })).not.toBeInTheDocument();

      fireEvent.mouseEnter(image);
      fireEvent.click(screen.getByRole("button", { name: "More models" }));
      fireEvent.click(screen.getByRole("button", { name: "Less models" }));
      fireEvent.mouseLeave(header, { clientX: 150 });
      act(() => vi.advanceTimersByTime(200));
      expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  });

  it("starts with five features and expands the rest from More", async () => {
    const features = Array.from({ length: 6 }, (_, index) => ({
      name: `Image Feature ${index + 1}`,
      description: "A feature.",
      href: `/create/image?task=text_to_image&model=aquile-image-2&variant=${index + 1}`,
      icon: "image",
    }));
    const menus = menusFromOfferings().map((menu) => (menu.key === "image" ? { ...menu, features } : menu));

    render(
      <TooltipProvider>
        <TopNav onOpenMenu={vi.fn()} menus={menus} />
      </TooltipProvider>,
    );
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);

    expect(screen.getByRole("link", { name: /Image Feature 1/ })).toHaveAttribute(
      "href",
      "/create/image?task=text_to_image&model=aquile-image-2&variant=1",
    );
    expect(screen.getByRole("link", { name: /Image Feature 5/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Image Feature 6/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "More features" }));

    expect(screen.getByRole("link", { name: /Image Feature 6/ })).toHaveAttribute(
      "href",
      "/create/image?task=text_to_image&model=aquile-image-2&variant=6",
    );
    expect(screen.getByRole("button", { name: "Less features" })).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(screen.getByRole("button", { name: "Less features" }));
    await waitFor(() => expect(screen.queryByRole("link", { name: /Image Feature 6/ })).not.toBeInTheDocument());
  });

  it("keeps a short model list compact without a More control", () => {
    const menus: SerializedMegaMenu[] = [
      {
        ...MEGA_MENUS[0],
        features: MEGA_MENUS[0].features.map(({ name, description, href }) => ({
          name,
          description,
          href,
          icon: "image",
        })),
        models: [{ name: "Solo Model", slug: "solo-model" }],
        previews: [],
      },
    ];

    render(
      <TooltipProvider>
        <TopNav onOpenMenu={vi.fn()} menus={menus} />
      </TooltipProvider>,
    );
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);

    expect(screen.queryByRole("button", { name: "More models" })).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Solo Model/ });
    expect(link).toHaveAttribute("href", "/create/image?model=solo-model");

    fireEvent.pointerEnter(link);
    expect(screen.getAllByText("Solo Model")).toHaveLength(2);
  });

  it("shows model details in a flyout when a model is hovered", () => {
    renderTopNav();
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);

    fireEvent.pointerEnter(screen.getByRole("link", { name: /Aquile Image 2/ }));

    expect(screen.getByText("Everyday images at 1 megapixel.")).toBeInTheDocument();
  });

  it("skips the model column when there are no models", () => {
    const { container } = render(<MegaMenuModels mode="image" models={[]} onClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("cross-fades to the next menu in place, one menu at a time", () => {
    renderTopNav();
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Image" }).parentElement as HTMLElement);
    expect(screen.getByRole("link", { name: "Generate Image" })).toBeInTheDocument();

    fireEvent.mouseEnter(screen.getByRole("link", { name: "Video" }).parentElement as HTMLElement);

    expect(screen.getByRole("link", { name: "Generate Video" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Generate Image" })).not.toBeInTheDocument();
  });

  it("hands the mobile menu button back to the shell", async () => {
    const { onOpenMenu } = renderTopNav();
    await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });

  it("sends guests through sign-in before opening Studio", () => {
    renderTopNav();
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/login?next=%2Fcreate%2Fvideo");
  });

  it("links signed-in users directly to Studio", () => {
    vi.mocked(useSessionUser).mockReturnValueOnce({
      user: { id: "user-1", email: null, avatarUrl: null },
      loading: false,
    });
    renderTopNav();
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/create/video");
  });

  it("does not render a balance link in the bar", () => {
    renderTopNav();
    expect(screen.queryByRole("link", { name: /balance/i })).not.toBeInTheDocument();
  });
});

describe("notifications", () => {
  it("opens a panel listing generation notifications and marks one read on select", async () => {
    renderTopNav();
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));

    const panel = await screen.findByRole("menu");
    expect(within(panel).getAllByText("Generation ready").length).toBeGreaterThan(0);
    const items = within(panel).getAllByRole("menuitem", {
      name: /Generation (ready|failed)/i,
    });
    for (const item of items) {
      expect(item).toHaveAttribute("href", "/assets");
    }

    await userEvent.click(items[0]);
    expect(markNotificationReadMock).toHaveBeenCalledWith("ntf_1");
  });

  it("shows an empty message when there are no notifications", async () => {
    render(
      <TooltipProvider>
        <TopNav onOpenMenu={vi.fn()} notifications={[]} />
      </TooltipProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(await screen.findByText("You're all caught up.")).toBeInTheDocument();
  });
});
