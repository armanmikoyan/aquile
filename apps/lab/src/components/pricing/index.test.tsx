import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/render";
import { Pricing } from ".";
import { testModels } from "@/test/fixtures/catalog";

describe("pricing", () => {
  it("opens on model rates billed by the second", () => {
    renderWithProviders(<Pricing models={testModels} />);

    expect(
      screen.getByRole("heading", {
        name: /Pay for what you create/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Open .*studio/i })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Open video studio" })).toHaveAttribute("href", "/create/video");
    expect(screen.getByRole("link", { name: "See model rates" })).toHaveAttribute("href", "#model-rates");
    expect(screen.getAllByText(/\/ second/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("tab", { name: "All models" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Video models" })).toHaveAttribute("aria-selected", "true");
  });

  it("filters the catalogue down to image models", async () => {
    renderWithProviders(<Pricing models={testModels} />);

    await userEvent.click(screen.getByRole("tab", { name: "Image models" }));

    const rates = within(screen.getByRole("region", { name: "Model rates" }));
    expect(rates.queryByRole("link", { name: /Open .*studio/i })).not.toBeInTheDocument();
    expect(rates.queryByText("Aquile Motion 2")).not.toBeInTheDocument();
    expect(rates.getAllByText("/ image").length).toBeGreaterThan(0);
  });

  it("shows audio models with per-render and per-second rates", async () => {
    const voice = testModels.find((model) => model.slug === "aquile-voice")!;
    const renderModel = {
      ...voice,
      id: "render-voice",
      slug: "render-voice",
      displayName: "Render Voice",
      unit: "per_render" as const,
    };
    renderWithProviders(<Pricing models={[...testModels, renderModel]} />);

    await userEvent.click(screen.getByRole("tab", { name: "Audio models" }));

    const rates = within(screen.getByRole("region", { name: "Model rates" }));
    expect(rates.queryByRole("link", { name: /Open .*studio/i })).not.toBeInTheDocument();
    expect(rates.getByRole("heading", { name: "Aquile Voice" })).toBeInTheDocument();
    expect(rates.getByRole("heading", { name: "Render Voice" })).toBeInTheDocument();
    expect(rates.getByText("/ render")).toBeInTheDocument();
    expect(rates.getAllByText("/ second").length).toBeGreaterThan(0);
  });

  it("keeps remaining vendor models available after the first page", async () => {
    const vendorModels = Array.from({ length: 16 }, (_, index) => ({
      ...testModels[1]!,
      id: `vendor-${index}`,
      slug: `vendor-${index}`,
      displayName: `Model ${index}`,
      vendor: { id: "bytedance", name: "ByteDance", logoUrl: null },
    }));
    renderWithProviders(<Pricing models={vendorModels} />);

    const rates = within(screen.getByRole("region", { name: "Model rates" }));
    expect(rates.getByRole("heading", { name: /^Model 14\b/ })).toBeInTheDocument();
    expect(rates.queryByRole("heading", { name: /^Model 15\b/ })).not.toBeInTheDocument();

    await userEvent.click(rates.getByRole("button", { name: "Load more models" }));

    expect(rates.getByRole("heading", { name: /^Model 15\b/ })).toBeInTheDocument();
    expect(rates.queryByRole("button", { name: "Load more models" })).not.toBeInTheDocument();
  });

  it("links rate rows to the studio with the model and resolution applied", async () => {
    renderWithProviders(<Pricing models={testModels} />);

    const rates = within(screen.getByRole("region", { name: "Model rates" }));
    expect(rates.getByRole("link", { name: /Aquile Motion 2.*720p/ })).toHaveAttribute(
      "href",
      "/create/video?model=aquile-motion-2&resolution=720p",
    );
    expect(rates.getByRole("link", { name: /Aquile Motion 2.*1080p/ })).toHaveAttribute(
      "href",
      "/create/video?model=aquile-motion-2&resolution=1080p",
    );

    await userEvent.click(screen.getByRole("tab", { name: "Audio models" }));
    expect(rates.getByRole("link", { name: /Aquile Voice/ })).toHaveAttribute(
      "href",
      "/create/audio?model=aquile-voice",
    );
  });

  it("sorts models by price", async () => {
    renderWithProviders(<Pricing models={testModels} />);

    const rates = within(screen.getByRole("region", { name: "Model rates" }));
    const trigger = rates.getByRole("button", { name: "Sort models: Featured" });
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Price: low to high" }));

    expect(rates.getByRole("button", { name: "Sort models: Price: low to high" })).toBeInTheDocument();
    const headings = rates.getAllByRole("heading", { level: 3 });
    expect(headings[0]).toHaveTextContent(/Aquile Motion 2/);
  });

  it("talks about balance and dollars, never credits", () => {
    const { container } = renderWithProviders(<Pricing models={testModels} />);

    expect(container.textContent).not.toMatch(/credit/i);
    expect(container.textContent).toMatch(/\$\d/);
  });
});
