import type { SiteEntries } from "../types";
import { collectionItems } from "../collection";

function artwork(id: string) {
  const item = collectionItems.find((image) => image.id === id);
  if (!item) throw new Error(`Missing login artwork: ${id}`);
  return item;
}

export const login = {
  hero: artwork("wolf-oath"),
  thumbnails: ["ashen-court", "moth-regent", "ember-falcon"].map(artwork),
} satisfies NonNullable<SiteEntries["login"]>;
