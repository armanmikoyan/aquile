import { expect, it, vi } from "vitest";
import { readOutput } from "./download";

it("rejects oversized declared lengths before buffering", async () => {
  const response = new Response("small", { headers: { "content-length": "100" } });

  expect(await readOutput(response, 5)).toBeNull();
  expect(response.bodyUsed).toBe(true);
});

it("stops a stream that exceeds its declared length", async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(3));
      controller.enqueue(new Uint8Array(3));
    },
    cancel,
  });

  const response = new Response(stream, { headers: { "content-length": "3" } });

  expect(await readOutput(response, 5)).toBeNull();
  expect(cancel).toHaveBeenCalledOnce();
  expect(stream.locked).toBe(false);
});

it("keeps a file exactly at the limit", async () => {
  expect(await readOutput(new Response("12345"), 5)).toEqual(Buffer.from("12345"));
});
