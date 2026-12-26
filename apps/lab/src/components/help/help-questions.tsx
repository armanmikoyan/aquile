import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Faq } from "@/components/faq";
import { Link } from "@/components/link";
import { HELP_TOPICS } from "./constants";

export function HelpQuestions() {
  return (
    <div className="space-y-6">
      {HELP_TOPICS.map(({ title, link, href, items }) => (
        <section key={title}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <h3 className="font-sans text-sm font-medium">{title}</h3>
            <Link
              href={href}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs text-brand hover:underline"
            >
              {link}
              <ArrowUpRightIcon aria-hidden className="size-3" />
            </Link>
          </div>
          <Faq
            items={items}
            questionClassName="min-h-11 py-3 text-label font-normal text-muted-foreground"
            answerClassName="max-w-prose pt-0 pb-4 text-label leading-relaxed"
          />
        </section>
      ))}
    </div>
  );
}
