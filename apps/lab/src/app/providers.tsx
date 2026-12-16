"use client";

import { useEffect } from "react";
import { Provider } from "jotai";
import { LikeBurstLayer } from "@/components/favorites/like-burst";
import { AccountSpotlightLayer } from "@/components/sidebar/account-spotlight";
import { MediaResync } from "@/components/media-resync";
import { MediaViewerProvider } from "@/components/media-viewer";
import { NavigationProgress } from "@/components/navigation-progress";
import { RouteWarmup } from "@/components/route-warmup";
import { TooltipProvider } from "@/ui/tooltip";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);

  return (
    <Provider>
      <NavigationProgress />
      <RouteWarmup />
      <MediaResync />
      <LikeBurstLayer />
      <AccountSpotlightLayer />
      <MediaViewerProvider>
        <TooltipProvider delayDuration={180}>{children}</TooltipProvider>
      </MediaViewerProvider>
    </Provider>
  );
}
