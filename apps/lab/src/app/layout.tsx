import { LogoFilters } from "@/components/model/logo-filters";
import { SITE_ENTRIES } from "@aquile/site-content";
import type { ReactNode } from "react";
import { io } from "next/cache";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/app/providers";
import { AppShell } from "@/app/shell";
import type { AppShellChrome, AppShellStudio } from "@/components/shell/state";
import { SOCIAL_SRC } from "@/components/brand/constants";
import { GoogleOneTap } from "@/components/auth/google-one-tap";
import { getBalance } from "@/lib/billing/balance";
import { menuFeaturesFromOfferings, menuModelsFromOfferings } from "@/components/nav/models";
import type { SerializedMegaMenu } from "@/components/nav/types";
import { getSite } from "@/lib/site/query";
import { getCatalog } from "@/lib/catalog/query";
import { catalogSnapshot } from "@/lib/catalog/snapshot";
import { resolveMediaItems, resolvePresetItems, studioTakes } from "@/lib/site/utils";
import { INTER, OUTFIT } from "@/app/fonts";
import "./globals.css";

const menus = SITE_ENTRIES.nav?.megaMenus.map((menu) => ({
  ...menu,
  features: menuFeaturesFromOfferings(catalogSnapshot, menu.key),
  models: menuModelsFromOfferings(catalogSnapshot, menu.key),
  previews: [],
  pending: true,
}));
const SITE_URL = process.env.SITE_URL ?? "https://aquile.ai";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Aquile.ai",
  manifest: "/manifest.webmanifest",
  title: {
    default: "Aquile.ai — Generative Studio",
    template: "%s — Aquile.ai",
  },
  description: "Generate cinematic video and images from a prompt. Pay as you go, keep every frame.",
  icons: {
    icon: [
      { url: "/brand/favicon.ico", sizes: "16x16 32x32 48x48 64x64" },
      { url: "/brand/icon-512.png", type: "image/png", sizes: "512x512" },
      { url: "/brand/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/brand/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: { url: "/brand/apple-icon.png", sizes: "180x180" },
  },
  openGraph: {
    title: "Aquile.ai — Generative Studio",
    description: "Generate cinematic video and images from a prompt. Pay as you go, keep every frame.",
    siteName: "Aquile.ai",
    type: "website",
    images: [{ url: SOCIAL_SRC, width: 1200, height: 630, alt: "Aquile.ai" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [SOCIAL_SRC],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0d10",
  colorScheme: "dark",
};

async function balance(): Promise<number | undefined> {
  await io();

  const { available, unavailable } = await getBalance();
  return unavailable ? undefined : available;
}

/**
 * Chrome is resolved at request time (never during the build), so the image
 * compiles without a live engine. The shell streams in with the local defaults
 * already painted; results are server-cached, so this is not a per-request cost.
 */
async function loadChrome(): Promise<AppShellChrome> {
  const [site, catalog] = await Promise.all([getSite("nav", "sidebar", "studio"), getCatalog()]);
  const studioEntry = site.entries.studio;
  const studio: AppShellStudio = {
    models: catalog.models,
    takes: {
      video: studioTakes("video", site),
      image: studioTakes("image", site),
      audio: studioTakes("audio", site),
    },
    presets: resolvePresetItems([...(studioEntry?.videoTakes ?? []), ...(studioEntry?.imageTakes ?? [])], site.assets),
  };
  const navMenus: SerializedMegaMenu[] | undefined = site.entries.nav?.megaMenus.map((menu) => ({
    ...menu,
    features: menuFeaturesFromOfferings(catalog.offerings, menu.key),
    models: menuModelsFromOfferings(catalog.offerings, menu.key),
    previews: resolveMediaItems(menu.previews, site.assets),
  }));

  return { navMenus, sidebar: site.entries.sidebar ?? null, studio };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark scroll-smooth motion-reduce:scroll-auto ${INTER.variable} ${OUTFIT.variable}`}
    >
      <body>
        <LogoFilters />
        <Providers>
          <AppShell
            menus={menus}
            sidebar={SITE_ENTRIES.sidebar}
            chromePromise={loadChrome()}
            balancePromise={balance()}
          >
            {children}
          </AppShell>
          <GoogleOneTap />
        </Providers>
      </body>
    </html>
  );
}
