import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Faq } from "@/components/faq";
import { Link } from "@/components/link";
import { HELP_TOPICS } from "./constants";

export function HelpQuestions() {
  return (
    <div className="space-y-6">
      {HELP_TOPICS.map(({ title, href, items }) => (
        <section key={title}>
          <h3 className="mb-1 font-sans text-sm font-medium">
            <Link
              href={href}
              className="inline-flex min-h-9 items-center gap-1.5 transition-colors hover:text-brand focus-visible:text-brand"
            >
              {title}
              <ArrowUpRightIcon aria-hidden className="size-3 text-muted-foreground" />
            </Link>
          </h3>
          <Faq items={items} />
        </section>
      ))}
    </div>
  );
}
