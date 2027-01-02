import { render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { useInfiniteScroll } from "./use-infinite-scroll";

function Gallery({ total }: { total: number }) {
  const [count, setCount] = useState(14);
  const ref = useInfiniteScroll(() => setCount(Math.min(count + 14, total)), {
    enabled: count < total,
    rearmOn: count,
    proximityPx: 800,
  });
  return <div ref={ref}>{count}</div>;
}

it("keeps loading past 70 without intersection events and stops at the partial final batch", async () => {
  const rect = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue({ top: 3000, bottom: 3040, height: 40 } as DOMRect);
  try {
    const view = render(<Gallery total={337} />);
    expect(view.container.textContent).toBe("14");
    rect.mockReturnValue({ top: 400, bottom: 440, height: 40 } as DOMRect);
    view.container.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(view.container.textContent).toBe("337"), { timeout: 3000 });
  } finally {
    rect.mockRestore();
  }
});
