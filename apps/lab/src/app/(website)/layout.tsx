import { Suspense, type ReactNode } from "react";
import { engineCached } from "@/lib/engine/data";
import { EMPTY_SITE } from "@/components/site/constants";
import type { SitePayload } from "@/components/site/types";
import { sitePath } from "@/components/site/utils";
import { SiteFooter } from "@/components/site-footer";

async function FooterChrome() {
  const site = (await engineCached<SitePayload>(sitePath(["footer"]))) ?? EMPTY_SITE;

  return <SiteFooter footer={site.entries.footer} />;
}

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="min-h-[calc(100svh-3rem)] flex-1">{children}</main>
      <Suspense fallback={<SiteFooter />}>
        <FooterChrome />
      </Suspense>
    </>
  );
}
