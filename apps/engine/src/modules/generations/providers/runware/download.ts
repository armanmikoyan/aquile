/** Count decoded bytes too. Content-Length may be absent or describe compressed data. */
export async function readOutput(response: Response, maxBytes: number): Promise<Buffer | null> {
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel();
    return null;
  }

  if (!response.body) {
    return Buffer.alloc(0);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        return Buffer.concat(chunks, size);
      }

      size += chunk.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }

      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
}
