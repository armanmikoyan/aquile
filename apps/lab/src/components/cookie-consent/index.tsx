"use client";

import { useLayoutEffect, useRef } from "react";
import { ArrowUpRightIcon, CookieIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { cn } from "cn";
import { Button } from "@/ui/button";
import { COOKIE_CONSENT_COPY } from "./constants";
import { useCookieConsent } from "./hooks";

export function CookieConsent() {
  const { open, leaving, choose } = useCookieConsent();

  const banner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = banner.current;
    if (!open || !element || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement.style;
    const resize = () => {
      root.setProperty("--consent-height", `${element.offsetHeight}px`);
      root.setProperty("--consent-width", `${element.offsetWidth}px`);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.removeProperty("--consent-height");
      root.removeProperty("--consent-width");
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={banner}
      role="region"
      aria-label={COOKIE_CONSENT_COPY.regionLabel}
      className={cn(
        "pointer-events-none fixed bottom-0 right-0 z-40 w-full @container p-2 pb-[max(.5rem,env(safe-area-inset-bottom))] sm:max-w-84 sm:p-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]",
        "[@media(height<30rem)_and_(width<60rem)]:max-w-184",
        "duration-150 ease-out motion-reduce:animate-none",
        leaving ? "animate-out fade-out-0" : "animate-in fade-in-0",
      )}
    >
      <div className="pointer-events-auto grid rounded-2xl bg-surface-raised/95 p-3 shadow-floating backdrop-blur-xl sm:p-4 @lg:grid-cols-[1fr_auto] @lg:gap-x-4 @lg:p-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <h2 className="flex items-center gap-2 text-base tracking-tight">
            <CookieIcon aria-hidden weight="duotone" className="size-6 text-brand" />
            {COOKIE_CONSENT_COPY.title}
          </h2>
          <Link
            href="/privacy#cookies"
            className="relative inline-flex items-center gap-1 text-2xs text-brand hover:text-brand-hover after:absolute after:-inset-y-2 after:inset-x-0"
          >
            {COOKIE_CONSENT_COPY.policyLink}
            <ArrowUpRightIcon aria-hidden weight="bold" className="size-3" />
          </Link>
        </div>
        <p className="mt-2 text-pretty text-label leading-relaxed text-muted-foreground @lg:mt-1 @lg:leading-snug">
          {COOKIE_CONSENT_COPY.description}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 @lg:col-start-2 @lg:row-span-2 @lg:row-start-1 @lg:mt-0 @lg:self-center">
          <Button variant="subtle" size="lg" className="hover:text-brand" onClick={() => choose("essential")}>
            {COOKIE_CONSENT_COPY.essential}
          </Button>
          <Button variant="subtle" size="lg" className="hover:text-brand" onClick={() => choose("all")}>
            {COOKIE_CONSENT_COPY.accept}
          </Button>
        </div>
      </div>
    </div>
  );
}
