import { Link } from "@/components/link";
import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { HELP_GUIDES } from "./constants";

export function HelpGuides() {
  return (
    <nav
      aria-label="Help guides"
      className="mt-5 grid gap-3 max-sm:no-scrollbar max-sm:auto-cols-[88%] max-sm:grid-flow-col max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:overscroll-x-contain sm:grid-cols-3"
    >
      {HELP_GUIDES.map((guide) => (
        <Link
          key={guide.title}
          href={guide.href}
          className="group block min-w-0 max-sm:snap-start rounded-lg bg-surface p-4 transition-colors hover:bg-surface-hover"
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
    </nav>
  );
}
