import { Suspense, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/app/providers";
import { AppShell, type AppShellChrome } from "@/app/shell";
import { SOCIAL_SRC } from "@/components/brand/constants";
import { GoogleOneTap } from "@/components/auth/google-one-tap";
import { CookieConsent } from "@/components/cookie-consent";
import type { EngineBalance } from "@/components/billing/types";
import { NavBalance, NavBalanceSkeleton } from "@/components/nav/nav-balance";
import { menuModelsFromOfferings } from "@/components/nav/models";
import type { SerializedMegaMenu } from "@/components/nav/types";
import { formatUSD } from "@/components/pricing/utils";
import { EMPTY_SITE } from "@/components/site/constants";
import type { SitePayload } from "@/components/site/types";
import type { OfferingsResponse } from "@/components/studio/types";
import { resolveMediaItems, sitePath } from "@/components/site/utils";
import { microsToUSD } from "@/components/studio/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineCached, engineGet } from "@/lib/engine/data";
import { INTER, SPACE_MONO } from "@/app/fonts";
import "./globals.css";

const SITE_URL = process.env.SITE_URL ?? "https://wildscape.ai";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Wildscape.ai",
  title: {
    default: "Wildscape.ai — Generative Studio",
    template: "%s — Wildscape.ai",
  },
  description: "Generate cinematic video and images from a prompt. Pay as you go, keep every frame.",
  icons: {
    icon: [
      { url: "/brand/favicon.ico", sizes: "any" },
      { url: "/brand/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: { url: "/brand/apple-icon.png", sizes: "180x180" },
  },
  openGraph: {
    title: "Wildscape.ai — Generative Studio",
    description: "Generate cinematic video and images from a prompt. Pay as you go, keep every frame.",
    siteName: "Wildscape.ai",
    type: "website",
    images: [{ url: SOCIAL_SRC, width: 1200, height: 630, alt: "Wildscape.ai" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [SOCIAL_SRC],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f1113",
  colorScheme: "dark",
};

async function balance(): Promise<number> {
  const data = await engineGet<{ balance: EngineBalance }>(ENGINE_PATHS.balance);

  return microsToUSD(data?.balance.availableMicros ?? 0);
}

async function NavSession() {
  return <NavBalance balance={await balance()} />;
}

async function SidebarBalance() {
  return <>{formatUSD(await balance())}</>;
}

/**
 * Chrome is resolved at request time (never during the build), so the image
 * compiles without a live engine. The shell streams in with the local defaults
 * already painted; results are server-cached, so this is not a per-request cost.
 */
async function loadChrome(): Promise<AppShellChrome> {
  const [cachedSite, offerings] = await Promise.all([
    engineCached<SitePayload>(sitePath(["nav", "sidebar"])),
    engineCached<OfferingsResponse>(ENGINE_PATHS.offerings),
  ]);
  const site = cachedSite ?? EMPTY_SITE;
  const navMenus: SerializedMegaMenu[] | undefined = site.entries.nav?.megaMenus.map((menu) => {
    const offered = menuModelsFromOfferings(offerings?.offerings, menu.key);

    return {
      ...menu,
      models: offered.length > 0 ? offered : menu.models,
      previews: resolveMediaItems(menu.previews, site.assets),
    };
  });

  return { navMenus, sidebar: site.entries.sidebar ?? null };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark scroll-smooth motion-reduce:scroll-auto ${INTER.variable} ${SPACE_MONO.variable}`}
    >
      <body>
        <Providers>
          <AppShell
            chromePromise={loadChrome()}
            navSession={
              <Suspense fallback={<NavBalanceSkeleton />}>
                <NavSession />
              </Suspense>
            }
            sidebarBalance={
              <Suspense
                fallback={<span className="inline-block h-3.5 w-11 skeleton-pulse rounded bg-surface-raised" />}
              >
                <SidebarBalance />
              </Suspense>
            }
          >
            {children}
          </AppShell>
          <GoogleOneTap />
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
