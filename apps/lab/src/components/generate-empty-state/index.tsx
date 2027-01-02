import { FilmSlateIcon as Clapperboard, ImageIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { MediaEmptyState } from "@/components/media-empty-state";
import { Button } from "@/ui/button";
import { GENERATE_EMPTY_COPY } from "./constants";

export function GenerateEmptyState() {
  return (
    <MediaEmptyState
      artwork="assets"
      className="mt-3"
      title={GENERATE_EMPTY_COPY.title}
      description={GENERATE_EMPTY_COPY.description}
      action={
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild size="cta">
            <Link href="/studio/video">
              <Clapperboard weight="bold" className="size-4.5" />
              {GENERATE_EMPTY_COPY.video}
            </Link>
          </Button>
          <Button asChild variant="secondary" size="cta">
            <Link href="/studio/image">
              <ImageIcon weight="bold" className="size-4.5" />
              {GENERATE_EMPTY_COPY.image}
            </Link>
          </Button>
        </div>
      }
    />
  );
}
