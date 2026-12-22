"use client";

import { useLayoutEffect, useRef } from "react";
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
    const resize = () => document.documentElement.style.setProperty("--consent-height", element.offsetHeight + "px");
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--consent-height");
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={banner}
      role="region"
      aria-label={COOKIE_CONSENT_COPY.regionLabel}
      className={cn(
        "flex flex-col items-center justify-center gap-2 bg-surface-inset px-3 py-2 md:flex-row md:gap-5",
        "duration-150 ease-out motion-reduce:animate-none",
        leaving ? "animate-out fade-out-0" : "animate-in fade-in-0",
      )}
    >
      <p className="text-xs text-muted-foreground">
        {COOKIE_CONSENT_COPY.description}{" "}
        <Link href="/privacy#cookies" className="underline underline-offset-2 hover:text-foreground">
          {COOKIE_CONSENT_COPY.policyLink}
        </Link>
      </p>
      <div className="grid w-full shrink-0 grid-cols-2 gap-2 md:w-auto">
        <Button variant="subtle" size="lg" onClick={() => choose("essential")}>
          {COOKIE_CONSENT_COPY.essential}
        </Button>
        <Button size="lg" onClick={() => choose("all")}>
          {COOKIE_CONSENT_COPY.accept}
        </Button>
      </div>
    </div>
  );
}
