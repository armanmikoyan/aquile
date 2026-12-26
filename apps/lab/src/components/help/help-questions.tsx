"use client";

import { useState } from "react";
import { ArrowUpRightIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { Faq } from "@/components/faq";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";
import { HELP_TOPICS } from "./constants";

export function HelpQuestions() {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const words = query.split(/\s+/);
  const topics = HELP_TOPICS.map((topic) => ({
    ...topic,
    items: topic.items.filter(({ question, answer }) => {
      const text = [topic.title, question, answer].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((topic) => topic.items.length);
  const count = topics.reduce((sum, topic) => sum + topic.items.length, 0);

  return (
    <div className="min-w-0">
      <label className="flex items-center gap-2 rounded-lg bg-surface-inset px-3 focus-within:ring-1 focus-within:ring-foreground/40">
        <MagnifyingGlassIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <input
          type="search"
          aria-label="Search help"
          placeholder="Search help topics"
          className="h-11 w-full min-w-0 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <p role="status" className="sr-only">
        {count} {count === 1 ? "answer" : "answers"}
      </p>
      {topics.map(({ title, link, href, items }) => (
        <section key={title} className="mt-6">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="font-sans text-sm font-medium">{title}</h2>
            <Link
              href={href}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs text-brand hover:underline"
            >
              {link}
              <ArrowUpRightIcon aria-hidden className="size-3" />
            </Link>
          </div>
          <Faq
            key={query}
            items={items}
            questionClassName="min-h-11 py-3 text-label font-normal hover:text-brand"
            answerClassName="max-w-prose pt-0 pb-4 text-label leading-relaxed"
          />
        </section>
      ))}
      {!count && (
        <div className="py-8 text-sm">
          <p>No matching questions. Try “upload” or “refund”.</p>
          <Button variant="secondary" className="mt-3" onClick={() => setSearch("")}>
            Clear search
          </Button>
        </div>
      )}
    </div>
  );
}
