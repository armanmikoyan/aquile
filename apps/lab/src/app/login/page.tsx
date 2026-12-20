import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ENGINE_AUTH_PATHS, SESSION_COOKIE } from "@/lib/auth/constants";
import type { SessionUser } from "@aquile/contracts/auth";
import { Login } from "@/components/login";
import { getSite } from "@/lib/site/query";
import { resolveMediaItem, resolveMediaItems } from "@/lib/site/utils";
import { engineRequest } from "@/lib/engine";
import type { LoginPageProps } from "./types";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: LoginPageProps) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (token) {
    const session = await engineRequest<{ user: SessionUser }>(ENGINE_AUTH_PATHS.session, { token });
    if (session.ok && session.data.user) redirect("/");
  }

  const [params, site] = await Promise.all([searchParams, getSite("login")]);
  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;
  const login = site.entries.login;
  const hero = login?.hero ? resolveMediaItem(login.hero, site.assets) : null;
  const thumbnails = resolveMediaItems(login?.thumbnails, site.assets);

  return <Login next={next} initialError={error} hero={hero} thumbnails={thumbnails} />;
}
