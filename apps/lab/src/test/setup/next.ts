import { vi } from "vitest";
import type React from "react";
type WithChildrenProps = {
  children?: React.ReactNode;
};

type MockLinkProps = Record<string, unknown> & WithChildrenProps;
vi.mock("next/link", async () => {
  const ReactModule = await import("react");
  const Link = ReactModule.forwardRef(function LinkMock(
    {
      href,
      children,
      prefetch: _prefetch,
      replace: _replace,
      scroll: _scroll,
      shallow: _shallow,
      passHref: _passHref,
      legacyBehavior: _legacyBehavior,
      locale: _locale,
      ...rest
    }: MockLinkProps,
    ref: React.Ref<HTMLAnchorElement>,
  ) {
    const url = typeof href === "string" ? href : ((href as { pathname?: string } | undefined)?.pathname ?? "#");

    return ReactModule.createElement("a", { ...(rest as object), ref, href: url }, children);
  });

  return { __esModule: true, default: Link, useLinkStatus: () => ({ pending: false }) };
});

vi.mock("next/image", async () => {
  const ReactModule = await import("react");
  const Image = ReactModule.forwardRef(function ImageMock(
    {
      src,
      alt,
      fill: _fill,
      priority: _priority,
      quality: _quality,
      loader: _loader,
      placeholder: _placeholder,
      blurDataURL: _blurDataURL,
      unoptimized: _unoptimized,
      ...rest
    }: Record<string, unknown> & { src?: unknown; alt?: string },
    ref: React.Ref<HTMLImageElement>,
  ) {
    const resolved = typeof src === "string" ? src : ((src as { src?: string } | undefined)?.src ?? "");

    return ReactModule.createElement("img", {
      ...(rest as object),
      ref,
      src: resolved,
      alt: alt ?? "",
    });
  });

  return { __esModule: true, default: Image };
});
