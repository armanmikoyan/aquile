import { readFile } from "node:fs/promises";

// A successful Next build can still contain only a loading fallback.
if (process.env.STATIC_ASSETS_HOST) {
  const html = await readFile(new URL("../.next/server/app/index.html", import.meta.url), "utf8");
  const posters = html.match(/<div data-wall-tile[^>]*>(?:<span[^>]*><\/span>)?<span[^>]*><img\b[^>]*>/g) ?? [];
  const origin = `https://${process.env.STATIC_ASSETS_HOST}/`;
  const hasPoster = posters.some((tag) => tag.includes(origin) || tag.includes(encodeURIComponent(origin)));
  if (!html.includes("data-wall-tile") || !hasPoster || /X-Amz-Signature/i.test(html)) {
    throw new Error("Expected a prerendered Home wall with permanent public posters.");
  }
}
