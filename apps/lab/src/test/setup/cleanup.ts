import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { resetNavigation } from "../mocks/navigation";

beforeEach(resetNavigation);

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
});
