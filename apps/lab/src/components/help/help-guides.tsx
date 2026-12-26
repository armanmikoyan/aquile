import { Link } from "@/components/link";
import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { HELP_GUIDES } from "./constants";

export function HelpGuides() {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      {HELP_GUIDES.map((guide) => (
        <Link
          key={guide.title}
          href={guide.href}
          className="group block rounded-lg bg-surface p-4 transition-colors hover:bg-surface-hover"
        >
          <p className="flex items-center gap-1.5 text-sm font-medium tracking-[-0.01em]">
            {guide.title}
            <ArrowUpRight
              weight="bold"
              className="size-3 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{guide.description}</p>
        </Link>
      ))}
    </div>
  );
}
