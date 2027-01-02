import { expect, it, vi } from "vitest";
import { incidentCheck } from "./monitor";

it("debounces downtime, retries failed delivery and reports recovery once", async () => {
  const notify = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  const probe = vi.fn().mockResolvedValue(false);
  const check = incidentCheck("worker", probe, notify);

  await check();
  await check();
  expect(notify).not.toHaveBeenCalled();
  await expect(check()).rejects.toThrow("offline");
  await check();
  await check();
  probe.mockResolvedValue(true);
  await check();
  await check();

  expect(notify.mock.calls.flat()).toEqual([
    "Aquile worker unavailable",
    "Aquile worker unavailable",
    "Aquile worker recovered",
  ]);
});
