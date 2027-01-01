import type { MediaKind } from "@aquile/contracts/media";
export type MediaCategory = "Portrait" | "Fashion" | "Abstract" | "City" | "Nature" | "Space" | "Cinematic";

export interface SeedAsset {
  id: string;
  localPath: string;
  storageKey: string;
  kind: MediaKind;
  contentType: string;
  width: number;
  height: number;
  durationMs: number | null;
  aspectRatio: `${number}:${number}`;
}

export interface SiteAsset {
  id: string;
  kind: MediaKind;
  url: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  aspectRatio: string | null;
}

export interface SiteMediaSeed {
  id: string;
  title: string;
  prompt: string;
  kind: MediaKind;
  category: MediaCategory;
  model: string;
  cost: number;
  duration?: string;
  createdAt: string;
  assetId: string;
  wallAssetId?: string;
  posterAssetId?: string;
  openingAssetId?: string;
  tileAssetId?: string;
}

export interface SiteNavFeatureSeed {
  name: string;
  description: string;
  href: string;
  icon: string;
}

export interface SiteNavModelSeed {
  name: string;
  slug: string;
  badge?: string;
  vendor?: string;
  logo?: string;
  description?: string;
}

export interface SiteMegaMenuSeed {
  key: "image" | "video" | "audio";
  label: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  features: SiteNavFeatureSeed[];
  models: SiteNavModelSeed[];
  previews: SiteMediaSeed[];
}

export interface SiteNavEntry {
  megaMenus: SiteMegaMenuSeed[];
}

export interface SiteSidebarLinkSeed {
  label: string;
  href: string;
  icon: string;
}

export interface SiteSidebarEntry {
  primaryLinks: SiteSidebarLinkSeed[];
  secondaryLinks: SiteSidebarLinkSeed[];
  accountLinks: SiteSidebarLinkSeed[];
}

export interface SiteFooterGroupSeed {
  title: string;
  links: { label: string; href: string }[];
}

export interface SiteFooterEntry {
  groups: SiteFooterGroupSeed[];
  copy?: {
    description: string;
    status: string;
    copyright: string;
    terms: string;
    privacy: string;
    payg: string;
  };
}

export interface SiteHomeEntry {
  wallColumns: SiteMediaSeed[][];
  imageItems: SiteMediaSeed[];
  promoVideo?: SiteMediaSeed;
  videoItems: SiteMediaSeed[];
}

export interface SiteExploreEntry {
  items: SiteMediaSeed[];
}

export interface TopUpPack {
  id: string;
  price: number;
  note: string;
  accent: string;
  popular?: boolean;
}

export interface SitePricingEntry {
  topUpPacks: TopUpPack[];
}

export interface SiteLoginEntry {
  hero: SiteMediaSeed;
  thumbnails: SiteMediaSeed[];
}

export interface SiteAudioTakeSeed {
  id: string;
  title: string;
  posterAssetId: string;
  duration: string;
  createdAt: string;
}

export interface SiteStudioEntry {
  videoTakes: SiteMediaSeed[];
  imageTakes: SiteMediaSeed[];
  audioTakes: SiteAudioTakeSeed[];
  referenceSamples: Record<string, string>;
}

export interface SiteEntries {
  nav?: SiteNavEntry | null;
  sidebar?: SiteSidebarEntry | null;
  footer?: SiteFooterEntry | null;
  home?: SiteHomeEntry | null;
  explore?: SiteExploreEntry | null;
  pricing?: SitePricingEntry | null;
  login?: SiteLoginEntry | null;
  studio?: SiteStudioEntry | null;
}

export interface SitePayload {
  entries: SiteEntries;
  assets: Record<string, SiteAsset>;
  urlsExpireAt: string | null;
}
