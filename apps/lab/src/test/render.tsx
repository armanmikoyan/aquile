import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { Provider } from "jotai";
import { TooltipProvider } from "@/ui/tooltip";
/** Renders a page with the providers the app shell normally supplies. */
export function renderWithProviders(ui: ReactNode) {
  return render(
    <Provider>
      <TooltipProvider>{ui}</TooltipProvider>
    </Provider>,
  );
}
