import { Suspense } from "react";
import { LoginBackdrop } from "@/components/login/login-backdrop";
import { LoginHero } from "@/components/login/login-hero";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth/session";
import { safeNext } from "@/lib/auth/utils";
import { SessionRetry } from "@/components/auth/session-retry";
import { Login } from "@/components/login";
import { getSite } from "@/lib/site/query";
import { resolveMediaItem, resolveMediaItems } from "@/lib/site/utils";
import type { LoginPageProps } from "./types";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: LoginPageProps) {
  const [params, session] = await Promise.all([searchParams, readSession()]);
  if (session === "unavailable") return <SessionRetry />;
  if (session && session !== "rejected") redirect(safeNext(params.next));

  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;
  return (
    <Login
      next={next}
      initialError={error}
      artwork={
        <Suspense fallback={<div aria-hidden className="hidden md:block" />}>
          <LoginArtwork />
        </Suspense>
      }
    />
  );
}

async function LoginArtwork() {
  const site = await getSite("login");
  const login = site.entries.login;
  const hero = login?.hero ? resolveMediaItem(login.hero, site.assets) : null;
  const thumbnails = resolveMediaItems(login?.thumbnails, site.assets);

  if (!hero && !thumbnails.length) return <LoginBackdrop />;
  return <LoginHero hero={hero} thumbnails={thumbnails} />;
}
