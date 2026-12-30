import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Faq } from "@/components/faq";
import { Link } from "@/components/link";
import { HELP_TOPICS } from "./constants";

export function HelpQuestions() {
  return (
    <div className="space-y-8">
      {HELP_TOPICS.map(({ title, href, items }) => (
        <section key={title}>
          <h3 className="mb-1 card-title">
            <Link
              href={href}
              className="flex w-fit min-h-8 items-center gap-1.5 underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:text-brand focus-visible:underline"
            >
              {title}
              <ArrowUpRightIcon aria-hidden size="1em" className="shrink-0" />
            </Link>
          </h3>
          <Faq items={items} />
        </section>
      ))}
    </div>
  );
}
