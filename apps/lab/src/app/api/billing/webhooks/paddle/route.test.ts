// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMock } from "@/test/mocks/fetch";
import { POST } from "./route";

const URL = "http://localhost:3000/api/billing/webhooks/paddle";
const SIGNATURE = "ts=1700000000;h1=abc123";

function webhook(body = '{"event_type":"transaction.completed"}', signature = SIGNATURE) {
  return new Request(URL, {
    method: "POST",
    headers: { "content-type": "application/json", "Paddle-Signature": signature },
    body,
  });
}

describe("Paddle webhook route", () => {
  beforeEach(() => {
    vi.stubEnv("ENGINE_URL", "http://engine.test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("forwards the exact body and signature to the engine", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ received: true }), { status: 200 }));

    const response = await POST(webhook());

    expect(fetchMock).toHaveBeenCalledWith(
      "http://engine.test/api/v1/billing/webhooks/paddle",
      expect.objectContaining({
        method: "POST",
        headers: { "content-type": "application/json", "Paddle-Signature": SIGNATURE },
        body: '{"event_type":"transaction.completed"}',
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }),
    );
    await expect(response.json()).resolves.toEqual({ received: true });
    expect(response.status).toBe(200);
  });

  it("keeps the engine's rejection status", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "The payment notification could not be verified." }), { status: 400 }),
    );

    const response = await POST(webhook());

    expect(response.status).toBe(400);
  });

  it("rejects a delivery without a signature", async () => {
    const request = new Request(URL, { method: "POST", body: "{}" });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an unreachable engine as unavailable", async () => {
    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

    const response = await POST(webhook());

    expect(response.status).toBe(503);
  });
});
