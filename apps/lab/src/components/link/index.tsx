"use client";

import { usePrefetch } from "@/hooks/use-prefetch";
import NextLink, { useLinkStatus } from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { createContext, useContext, useEffect, useRef } from "react";
import { NAVIGATION_SETTLED_EVENT, NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";

/**
 * Reports this link's pending navigation to the top progress bar. A valid
 * click starts the bar immediately because menus and drawers unmount this
 * component before Next's pending state arrives.
 */
function LinkPending() {
  const { pending } = useLinkStatus();
  const started = useRef(false);

  useEffect(() => {
    if (pending) {
      started.current = true;
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    } else if (started.current) {
      started.current = false;
      window.dispatchEvent(new Event(NAVIGATION_SETTLED_EVENT));
    }
  }, [pending]);

  return null;
}

export const LoginContext = createContext<((next: string) => void) | null>(null);

/** Let Next handle routing. Only client-owned filters can skip a server render. */
function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, openLogin: ((next: string) => void) | null) {
  const link = event.currentTarget;

  if (
    event.defaultPrevented ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self") ||
    link.origin !== window.location.origin ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;

  if (openLogin && link.pathname === "/login" && !new URL(link.href).searchParams.has("error")) {
    event.preventDefault();
    openLogin(new URL(link.href).searchParams.get("next") ?? "");
    return;
  }

  if (link.pathname !== window.location.pathname) {
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    return;
  }

  // Recreate needs the server to resolve the signed-in user's original generation.
  if (new URL(link.href).searchParams.has("recreate")) return;
  if (link.search === window.location.search) return;
  if (!link.pathname.startsWith("/create/") && link.pathname !== "/assets") return;

  event.preventDefault();
  window.history.pushState(null, "", link.href);
}

/** `next/link` that drives the navigation progress bar from Next's own pending state. */
export function Link({ children, href, target, onClick, ...props }: ComponentProps<typeof NextLink>) {
  const openLogin = useContext(LoginContext);
  const warm = usePrefetch();

  function onIntent() {
    if (
      props.prefetch !== undefined ||
      typeof href !== "string" ||
      target === "_blank" ||
      !href.startsWith("/") ||
      href.startsWith("//")
    )
      return;

    if (href.split(/[?#]/)[0] !== window.location.pathname) warm(href);
  }

  return (
    <NextLink
      prefetch={false}
      {...props}
      onMouseEnter={(event) => {
        props.onMouseEnter?.(event);
        if (!event.defaultPrevented) onIntent();
      }}
      onTouchStart={(event) => {
        props.onTouchStart?.(event);
        if (!event.defaultPrevented) onIntent();
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        if (!event.defaultPrevented) onIntent();
      }}
      href={href}
      target={target}
      onClick={(event) => {
        onClick?.(event);
        handleLinkClick(event, openLogin);
      }}
    >
      {children}
      <LinkPending />
    </NextLink>
  );
}
