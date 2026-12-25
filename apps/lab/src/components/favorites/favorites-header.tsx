import { StudioLink } from "@/components/page-header/studio-link";
import { PageHeader } from "@/components/page-header";
import { FAVORITES_COPY } from "./constants";

/** Static copy, so the loading state renders the same header and nothing shifts when frames land. */
export function FavoritesHeader() {
  return <PageHeader title={FAVORITES_COPY.title} description={FAVORITES_COPY.description} action={<StudioLink />} />;
}
