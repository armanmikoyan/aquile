import { describe, expect, it, vi } from "vitest";

vi.mock("@/infra/logger", () => ({ logger: { error: vi.fn() } }));

import { logger } from "@/infra/logger";
import { publish, subscribe } from ".";

describe("events", () => {
  it("delivers a payload to every listener until it stops listening", async () => {
    const handler = vi.fn();
    const stop = subscribe("test.delivered", handler);

    await expect(publish("test.delivered", { id: 1 })).resolves.toBe(true);
    stop();
    await expect(publish("test.delivered", { id: 2 })).resolves.toBe(false);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ id: 1 });
  });

  it("logs a failing handler instead of throwing at the publisher", async () => {
    const stop = subscribe("test.failing", async () => {
      throw new Error("boom");
    });

    await expect(publish("test.failing", {})).resolves.toBe(false);
    stop();

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ event: "test.failing" }),
      "Event handler failed",
    );
  });
});
