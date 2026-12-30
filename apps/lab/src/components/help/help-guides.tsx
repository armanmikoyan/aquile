import { Link } from "@/components/link";
import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { HELP_GUIDES } from "./constants";

export function HelpGuides() {
  return (
    <nav
      aria-label="Help guides"
      className="mt-5 grid gap-3 no-scrollbar max-sm:auto-cols-[88%] max-sm:grid-flow-col max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:overscroll-x-contain sm:grid-cols-3"
    >
      {HELP_GUIDES.map((guide) => (
        <Link
          key={guide.title}
          href={guide.href}
          className="group block min-w-0 max-sm:snap-start rounded-lg bg-surface p-4 transition-colors hover:bg-surface-hover"
        >
          <p className="card-title">
            {guide.title}
            <ArrowUpRight
              weight="bold"
              className="ml-1.5 inline-block size-3.5 align-middle text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </p>
          <p className="mt-1.5 description-text">{guide.description}</p>
        </Link>
      ))}
    </nav>
  );
}
