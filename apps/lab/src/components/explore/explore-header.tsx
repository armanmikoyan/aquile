import { StudioLink } from "@/components/page-header/studio-link";
import { PageHeader } from "@/components/page-header";
import { EXPLORE_COPY } from "./constants";

/** Static copy, so the loading state renders the same header and nothing shifts when content lands. */
export function ExploreHeader() {
  return <PageHeader title={EXPLORE_COPY.title} description={EXPLORE_COPY.description} action={<StudioLink />} />;
}
