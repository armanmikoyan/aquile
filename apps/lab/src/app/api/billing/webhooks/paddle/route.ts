import { NextResponse } from "next/server";

const WEBHOOK_PATH = "/api/v1/billing/webhooks/paddle";
const FORWARD_TIMEOUT_MS = 10_000;

function engineUrl(): string {
  const url = process.env.ENGINE_URL;

  if (!url) throw new Error("ENGINE_URL is not set.");

  return url.replace(/\/+$/, "");
}

/**
 * Paddle needs a public URL, but the engine stays on the private compose
 * network. Forward the exact body and signature so the engine can verify it.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("Paddle-Signature");

  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });

  const body = await request.text();

  try {
    const response = await fetch(`${engineUrl()}${WEBHOOK_PATH}`, {
      method: "POST",
      headers: { "content-type": "application/json", "Paddle-Signature": signature },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS),
    });

    if (response.status === 204) return new NextResponse(null, { status: 204 });

    const payload: unknown = await response.json().catch(() => null);

    return NextResponse.json(payload, { status: response.status });
  } catch {
    return NextResponse.json({ error: "The payment service is unavailable." }, { status: 503 });
  }
}
