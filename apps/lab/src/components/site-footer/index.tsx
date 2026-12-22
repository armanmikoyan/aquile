import { Link } from "@/components/link";
import { LogoLockup } from "@/components/brand";
import type { SiteFooterEntry } from "@/lib/site/types";
import { FOOTER_COPY, FOOTER_GROUPS } from "./constants";

export function SiteFooter({ footer }: { footer?: SiteFooterEntry | null }) {
  const groups = footer?.groups ?? FOOTER_GROUPS;
  const copy = footer?.copy ?? FOOTER_COPY;

  return (
    <footer id="site-footer" className="px-3 py-5 sm:px-5 sm:py-10">
      <div className="flex w-full flex-col gap-5 sm:gap-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div>
            <LogoLockup compact className="w-68" />
            <p className="mt-3 max-w-70 text-xs leading-relaxed text-muted-foreground">{copy.description}</p>
            <div className="mt-4 text-xs text-muted-foreground">{copy.status}</div>
          </div>
          <div className="grid grid-cols-2 gap-12 sm:gap-20">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-medium text-muted-foreground">{group.title}</p>
                <div className="mt-3 flex flex-col gap-2.5">
                  {group.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="w-fit text-xs text-foreground/70 transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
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
