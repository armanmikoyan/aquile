import { Link } from "@/components/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/ui/button";
import { FAVORITES_COPY } from "./constants";

/** Static copy, so the loading state renders the same header and nothing shifts when frames land. */
export function FavoritesHeader() {
  return (
    <PageHeader
      title={FAVORITES_COPY.title}
      description={FAVORITES_COPY.description}
      action={
        <Button asChild variant="subtle" size="cta-sm">
          <Link href="/create/video">{FAVORITES_COPY.openInStudio}</Link>
        </Button>
      }
    />
  );
}
