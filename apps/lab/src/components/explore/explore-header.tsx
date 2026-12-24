import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/ui/button";
import { EXPLORE_COPY } from "./constants";

/** Static copy, so the loading state renders the same header and nothing shifts when content lands. */
export function ExploreHeader() {
  return (
    <PageHeader
      title={EXPLORE_COPY.title}
      description={EXPLORE_COPY.description}
      action={
        <Button asChild variant="subtle" size="cta-sm">
          <Link href="/create/video">
            {EXPLORE_COPY.action}
            <ArrowUpRight weight="bold" className="size-3.5" />
          </Link>
        </Button>
      }
    />
  );
}
