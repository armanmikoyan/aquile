import { Link } from "@/components/link";
import { FooterLogo } from "@/components/brand";
import type { ModelOption } from "@/lib/catalog/types";
import type { SiteFooterEntry } from "@/lib/site/types";
import { FOOTER_COPY, FOOTER_GROUPS, FOOTER_MODEL_GROUPS } from "./constants";

function modelGroups(models: readonly ModelOption[]) {
  return FOOTER_MODEL_GROUPS.flatMap(({ mode, title }) => {
    const links = models
      .filter((model) => model.capabilities.modes.includes(mode))
      .map((model) => ({
        label: model.displayName,
        href: `/create/${mode}?model=${model.slug}`,
      }));

    return links.length > 0 ? [{ title, links }] : [];
  });
}

function FooterLink({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="block w-fit max-w-full break-inside-avoid py-0.75 text-label wrap-anywhere text-muted-foreground transition-colors hover:text-brand focus-visible:text-brand"
    >
      {label}
    </Link>
  );
}

export function SiteFooter({
  footer,
  models = [],
}: {
  footer?: SiteFooterEntry | null;
  models?: readonly ModelOption[];
}) {
  const groups = footer?.groups ?? FOOTER_GROUPS;
  const copy = footer?.copy ?? FOOTER_COPY;
  const modelGroupList = modelGroups(models);
  const allGroups = [...groups, ...modelGroupList].map((group) => ({
    ...group,
    wide: group.links.length > 12,
  }));

  return (
    <footer id="site-footer" className="mt-6 px-page sm:mt-8 lg:mt-12">
      <div className="flex flex-col gap-5 border-t border-border py-4 md:py-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-[minmax(11rem,1.4fr)_repeat(6,minmax(0,1fr))]">
          <div className="col-span-2 sm:col-span-1">
            <FooterLogo />
            <p className="mt-2 max-w-64 text-label leading-relaxed text-muted-foreground">{copy.description}</p>
            <div className="mt-3 text-xs text-muted-foreground">{copy.status}</div>
          </div>
          {allGroups.map((group) => (
            <div key={group.title} className={group.wide ? "col-span-2 min-w-0" : "min-w-0"}>
              <p className="text-label font-semibold text-foreground">{group.title}</p>
              <div className={group.wide ? "mt-1 columns-2 gap-4" : "mt-1"}>
                {group.links.map((link) => (
                  <FooterLink key={link.href} {...link} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>{copy.copyright}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/terms" className="transition-colors hover:text-brand">
              {copy.terms}
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-brand">
              {copy.privacy}
            </Link>
            <span>{copy.payg}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
