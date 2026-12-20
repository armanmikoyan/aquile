import type { SiteEntries, SeedAsset } from "./types";

// A broken reference must fail before seeding or rendering a partial gallery.
export function validateContent(entries: SiteEntries, assets: readonly SeedAsset[]) {
  const ids = new Set(assets.map((asset) => asset.id));
  if (ids.size !== assets.length) throw new Error("Duplicate public asset ID");

  function visit(value: unknown, path: string) {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (key === "assetId" || key.endsWith("AssetId") || path.endsWith(".referenceSamples")) {
        if (typeof child !== "string" || !ids.has(child)) throw new Error(`Unknown public asset at ${path}.${key}`);
      } else {
        visit(child, `${path}.${key}`);
      }
    }
  }

  visit(entries, "site");
}
