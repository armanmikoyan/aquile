import { Suspense, type ReactNode } from "react";
import { getSite } from "@/lib/site/query";
import { SiteFooter } from "@/components/site-footer";

async function FooterChrome() {
  const site = await getSite("footer");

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
