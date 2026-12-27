import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { SheetHandle } from "./sheet-handle";

vi.mock("@/hooks/use-mobile", () => ({ useMobile: () => true }));

function Drawer() {
  const [expanded, setExpanded] = useState(false);
  return (
    <div data-sheet-root data-testid="workspace">
      <div data-testid="drawer">
        <SheetHandle slide expanded={expanded} onExpandedChange={setExpanded} aria-label="Settings" />
      </div>
    </div>
  );
}

it("slides a bottom drawer both ways and still allows tapping", () => {
  render(<Drawer />);
  const container = screen.getByTestId("workspace");
  const panel = screen.getByTestId("drawer");
  const handle = screen.getByRole("button");
  vi.spyOn(container, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500, 320, 44));
  vi.spyOn(handle, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500, 320, 44));
  vi.spyOn(panel, "getBoundingClientRect")
    .mockReturnValueOnce(new DOMRect(0, 500, 320, 244))
    .mockReturnValue(new DOMRect(0, 300, 320, 244));
  for (const [start, end, offset] of [
    [500, 440, 140],
    [300, 360, 60],
  ] as const) {
    const target = start === 500 ? container : panel;
    fireEvent.touchStart(target, { touches: [{ clientX: 100, clientY: start }] });
    fireEvent.touchMove(target, { touches: [{ clientX: 100, clientY: end }] });
    expect(panel.style.translate).toBe(`0 ${offset}px`);
    fireEvent.touchEnd(target, { touches: [] });
    expect(handle).toHaveAttribute("aria-expanded", String(start > end));
  }
  fireEvent.pointerDown(handle, { pointerType: "touch" });
  fireEvent.click(handle, { detail: 1 });
  expect(handle).toHaveAttribute("aria-expanded", "true");
});
