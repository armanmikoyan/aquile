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
    <Link href={href} className="w-fit text-xs text-foreground/70 transition-colors hover:text-foreground">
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
  const allGroups = [...groups.slice(0, 1), ...modelGroupList, ...groups.slice(1)];

  return (
    <footer id="site-footer" className="mt-10 bg-surface px-3 py-6 sm:mt-16 sm:px-5 sm:py-10">
      <div className="flex w-full flex-col gap-5 sm:gap-8">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 lg:grid-cols-3 xl:grid-cols-6">
          <div className="col-span-2 lg:col-span-3 xl:col-span-1">
            <FooterLogo />
            <p className="mt-3 max-w-70 text-xs leading-relaxed text-muted-foreground">{copy.description}</p>
            <div className="mt-4 text-xs text-muted-foreground">{copy.status}</div>
          </div>
          {allGroups.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-medium text-muted-foreground">{group.title}</p>
              <div className="mt-3 flex flex-col gap-2.5">
                {group.links.map((link) => (
                  <FooterLink key={link.href} {...link} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row">
          <p>{copy.copyright}</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="transition-colors hover:text-foreground">
              {copy.terms}
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">
              {copy.privacy}
            </Link>
            <span>{copy.payg}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
