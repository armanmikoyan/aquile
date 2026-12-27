import type { ReactElement } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { testModels } from "@/test/fixtures/catalog";
import { TooltipProvider } from "@/ui/tooltip";
import { ModelPicker } from "./model-picker";

const videoModels = testModels.filter((model) => model.capabilities.modes.includes("video"));

function renderPicker(onChange = vi.fn()) {
  render(
    <ModelPicker variant="detailed" models={videoModels} value={videoModels[0].id} onChange={onChange}>
      <button type="button">Open models</button>
    </ModelPicker>,
  );

  return onChange;
}

async function openPicker() {
  await userEvent.click(screen.getByRole("button", { name: "Open models" }));

  return screen.findByRole("dialog", { name: "Choose a model" });
}

function renderWithTooltip(ui: ReactElement) {
  return render(<TooltipProvider delayDuration={0}>{ui}</TooltipProvider>);
}

describe("model picker", () => {
  it("opens on the featured models rather than the selected model's vendor", async () => {
    renderPicker();

    const dialog = await openPicker();
    const nav = within(dialog).getByRole("navigation", { name: "Model groups" });

    expect(within(nav).getByRole("button", { name: /Featured/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByRole("button", { name: /Aquile Motion 2/ })).toBeInTheDocument();
    expect(within(dialog).getAllByText("Native audio").length).toBeGreaterThan(0);
  });

  it("groups models without a vendor under Other", async () => {
    const orphan = { ...videoModels[0], id: "orphan", slug: "orphan", displayName: "Orphan Model", vendor: null };
    render(
      <ModelPicker variant="detailed" models={[videoModels[0], orphan]} value={orphan.id} onChange={vi.fn()}>
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    const dialog = await openPicker();
    const nav = within(dialog).getByRole("navigation", { name: "Model groups" });
    await userEvent.click(within(nav).getByRole("button", { name: /Other/ }));

    expect(within(nav).getByRole("button", { name: /Other/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByRole("button", { name: /Orphan Model/ })).toBeInTheDocument();
  });

  it("selects a model from its vendor group", async () => {
    const onChange = renderPicker();

    const dialog = await openPicker();
    expect(within(dialog).queryByRole("searchbox")).toBeNull();
    const nav = within(dialog).getByRole("navigation", { name: "Model groups" });
    await userEvent.click(within(nav).getByRole("button", { name: /ByteDance/ }));

    expect(within(dialog).getByRole("button", { name: /Seedance/ })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Aquile Motion 2/ })).not.toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: /Seedance/ }));

    expect(onChange).toHaveBeenCalledWith(videoModels[1].id);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows every model grouped by vendor", async () => {
    renderPicker();

    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));

    expect(within(dialog).getAllByText("ByteDance").length).toBeGreaterThan(0);
    expect(within(dialog).getAllByRole("button", { name: /Aquile Motion 2|Seedance/ })).toHaveLength(2);
  });

  it("returns to the featured models from another group", async () => {
    renderPicker();

    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: /Featured/ }));

    expect(within(dialog).getByRole("button", { name: /Featured/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByRole("button", { name: /Aquile Motion 2/ })).toBeInTheDocument();
  });

  it("filters to a single vendor from the sidebar", async () => {
    renderPicker();

    const dialog = await openPicker();
    const nav = within(dialog).getByRole("navigation", { name: "Model groups" });
    await userEvent.click(within(nav).getByRole("button", { name: /ByteDance/ }));

    expect(within(dialog).getByRole("button", { name: /Seedance/ })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Aquile Motion 2/ })).not.toBeInTheDocument();
  });

  it("shows the hovered model but falls back to the selected one inside its category", async () => {
    renderPicker();

    const dialog = await openPicker();
    const details = within(dialog).getByRole("complementary", { name: "Model details" });

    expect(within(details).getByText("Aquile Motion 2")).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));
    const seedance = within(dialog).getByRole("button", { name: /Seedance/ });
    await userEvent.hover(seedance);
    expect(within(details).getByText("Seedance")).toBeInTheDocument();

    fireEvent.pointerLeave(seedance.closest(".overflow-y-auto") as Element);

    expect(within(details).getByText("Aquile Motion 2")).toBeInTheDocument();
    expect(within(details).queryByText("Seedance")).not.toBeInTheDocument();

    await userEvent.hover(seedance);
    fireEvent.pointerOut(seedance, { relatedTarget: document.body });
    await waitFor(() => expect(within(details).getByText("Aquile Motion 2")).toBeInTheDocument());

    const nav = within(dialog).getByRole("navigation", { name: "Model groups" });
    await userEvent.click(within(nav).getByRole("button", { name: /ByteDance/ }));

    const row = within(dialog).getByRole("button", { name: /Seedance/ });
    await userEvent.hover(row);
    fireEvent.pointerLeave(row.closest(".overflow-y-auto") as Element);

    expect(within(details).getByText("Seedance")).toBeInTheDocument();
  });

  it("separates model metadata with dots", async () => {
    renderPicker();

    const dialog = await openPicker();
    const details = within(dialog).getByRole("complementary", { name: "Model details" });
    const row = within(dialog).getByRole("button", { name: /Aquile Motion 2/ });

    expect(within(details).getByText("720p · 1080p")).toBeInTheDocument();
    expect(within(details).getByText("16:9 · 9:16 · 1:1 · 4:3 · 3:4 · 21:9")).toBeInTheDocument();
    expect(within(details).getByText("Image · Video")).toBeInTheDocument();
    expect(within(row).getAllByText("·")).toHaveLength(3);
  });

  it("disables models unavailable for the active task without a badge", async () => {
    const onChange = vi.fn();
    renderWithTooltip(
      <ModelPicker
        variant="detailed"
        models={videoModels}
        value={videoModels[0].id}
        isUnavailable={(model) => model.id === videoModels[1].id}
        unavailableTooltip={() => "This model can't perform this task."}
        onChange={onChange}
      >
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));

    const unavailable = within(dialog).getByRole("button", { name: /Seedance/ });
    expect(unavailable).toBeDisabled();
    expect(within(unavailable).queryByText("Uncapable")).not.toBeInTheDocument();
    await userEvent.hover(unavailable);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("This model can't perform this task.");
    fireEvent.click(unavailable);
    expect(onChange).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("button", { name: /Aquile Motion 2/ })).toBeEnabled();
  });

  it("shows promotional badges on models", async () => {
    const badged = { ...videoModels[1], badge: "Top" };
    renderWithTooltip(
      <ModelPicker variant="detailed" models={[videoModels[0], badged]} value={videoModels[0].id} onChange={vi.fn()}>
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByRole("button", { name: /All models/ }));

    expect(within(dialog).getAllByText("Top").length).toBeGreaterThan(0);
  });
});

describe("model picker list", () => {
  function renderList(onChange = vi.fn()) {
    renderWithTooltip(
      <ModelPicker models={testModels} value={testModels[0].id} onChange={onChange}>
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    return onChange;
  }

  it("disables unavailable models in the compact picker", async () => {
    const onChange = vi.fn();
    renderWithTooltip(
      <ModelPicker
        models={testModels}
        value={testModels[0].id}
        isUnavailable={(model) => model.id === testModels[1].id}
        onChange={onChange}
      >
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    const dialog = await openPicker();
    const unavailable = within(dialog).getByRole("button", { name: /Seedance/ });
    expect(unavailable).toBeDisabled();
    expect(within(unavailable).queryByText("Uncapable")).not.toBeInTheDocument();
    fireEvent.click(unavailable);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("groups the models into featured and all models without a details pane", async () => {
    renderList();

    const dialog = await openPicker();

    expect(within(dialog).getByText("Featured")).toBeInTheDocument();
    expect(within(dialog).getByText("All models")).toBeInTheDocument();
    expect(within(dialog).queryByRole("navigation", { name: "Model groups" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("complementary", { name: "Model details" })).not.toBeInTheDocument();
  });

  it("picks a model from the list", async () => {
    const onChange = renderList();

    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByRole("button", { name: /Seedance/ }));

    expect(onChange).toHaveBeenCalledWith(testModels[1].id);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("opens the grouped list without search", async () => {
    renderList();

    const dialog = await openPicker();
    expect(within(dialog).queryByRole("searchbox")).toBeNull();
  });

  it("renders a custom footer", async () => {
    renderWithTooltip(
      <ModelPicker models={testModels} value={testModels[0].id} onChange={vi.fn()} footer={<span>Compare models</span>}>
        <button type="button">Open models</button>
      </ModelPicker>,
    );

    const dialog = await openPicker();
    expect(within(dialog).getByText("Compare models")).toBeInTheDocument();
  });
});
