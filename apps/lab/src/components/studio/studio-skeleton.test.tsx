import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { expect, it } from "vitest";
import { StudioSkeleton } from "./studio-skeleton";

it("lets users switch preview tabs while Studio resolves the requested task", async () => {
  const { container } = render(
    <Provider>
      <StudioSkeleton mode="image" />
    </Provider>,
  );
  expect(screen.getByText("Model")).toBeInTheDocument();
  expect(screen.getByText("Aspect ratio")).toBeInTheDocument();
  expect(screen.queryByText("Duration")).toBeNull();
  expect(screen.getByRole("tab", { name: "How it works" })).toHaveAttribute("aria-selected", "true");
  await userEvent.click(screen.getByRole("tab", { name: "My generations" }));
  expect(screen.getByText("All generations")).toBeInTheDocument();
  expect(container.querySelector("[data-generation-skeleton]")).not.toBeNull();
});
