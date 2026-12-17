"use client";

import NextLink, { useLinkStatus } from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useEffect, useRef } from "react";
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

/**
 * Same-route query changes (a task or model selection already inside a studio)
 * never need a server round trip: update the URL directly so the client reads
 * the new search params and updates its state on the same paint.
 */
function handleLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  href: ComponentProps<typeof NextLink>["href"],
  target: ComponentProps<typeof NextLink>["target"],
  onClick: ComponentProps<typeof NextLink>["onClick"],
) {
  onClick?.(event);

  if (
    event.defaultPrevented ||
    typeof href !== "string" ||
    (target && target !== "_self") ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  let url: URL;

  try {
    url = new URL(href, window.location.href);
  } catch {
    return;
  }

  if (url.origin !== window.location.origin) return;

  if (url.pathname !== window.location.pathname) {
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    return;
  }

  if (url.search === window.location.search) return;

  event.preventDefault();
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

/** `next/link` that drives the navigation progress bar from Next's own pending state. */
export function Link({ children, href, target, onClick, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink {...props} href={href} target={target} onClick={(event) => handleLinkClick(event, href, target, onClick)}>
      {children}
      <LinkPending />
    </NextLink>
  );
}
