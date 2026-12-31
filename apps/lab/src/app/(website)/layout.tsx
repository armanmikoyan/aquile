import { Suspense, type ReactNode } from "react";
import { getCatalog } from "@/lib/catalog/query";
import { studioModels } from "@/lib/catalog/snapshot";
import { getSite } from "@/lib/site/query";
import { SiteFooter } from "@/components/site-footer";

async function FooterChrome() {
  const [site, catalog] = await Promise.all([getSite("footer"), getCatalog()]);
  const models = catalog.models.length > 0 ? catalog.models : studioModels;

  return <SiteFooter footer={site.entries.footer} models={models} />;
}

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="min-h-[calc(100dvh-3rem)] flex-none">{children}</main>
      <Suspense fallback={<SiteFooter models={studioModels} />}>
        <FooterChrome />
      </Suspense>
    </>
  );
}
