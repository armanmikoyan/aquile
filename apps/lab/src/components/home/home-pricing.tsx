import { MediaSkeleton } from "@/components/media-skeleton";
import { Link } from "@/components/link";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { SectionHeader } from "@/components/section-header";
import { SectionMore } from "@/components/section-more";
import { Button } from "@/ui/button";
import { CheckList } from "@/ui/check-list";
import { HOME_COPY, PRICING_GRID_CELLS, PRICING_POINTS } from "./constants";
import { HomeMediaTile } from "./home-media-tile";
import type { HomePricingProps } from "./types";

export function HomePricing({ loading, items = [], pricingPoints = PRICING_POINTS }: HomePricingProps) {
  const cells = loading ? PRICING_GRID_CELLS.map(() => null) : items.slice(0, PRICING_GRID_CELLS.length);

  return (
    <section>
      <div className="w-full px-3 pt-6 sm:px-5 sm:pt-16">
        <SectionHeader
          title={
            <>
              {HOME_COPY.pricing.titleBefore}
              {HOME_COPY.pricing.titleAccent}
              {HOME_COPY.pricing.titleAfter}
            </>
          }
          size="display"
          description={HOME_COPY.pricing.description}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="cta">
                <Link href="/pricing">
                  {HOME_COPY.pricing.primaryAction}
                  <ArrowRight weight="bold" className="size-3.5" />
                </Link>
              </Button>
              <Button asChild variant="line" size="cta">
                <Link href="/settings/billing">{HOME_COPY.pricing.secondaryAction}</Link>
              </Button>
            </div>
          }
          className="mb-4 sm:mb-6"
        />

        <CheckList items={pricingPoints} className="mb-4 sm:mb-6" />

        <div className="relative">
          <div className="-mx-[calc(.75rem-var(--spacing-gallery))] overflow-hidden sm:mx-0 lg:aspect-16/9 lg:max-h-[60rem] lg:w-full">
            <div className="grid grid-cols-2 auto-rows-[9rem] gap-gallery sm:gap-2 lg:h-full lg:auto-rows-auto lg:grid-cols-8 lg:grid-rows-11">
              {cells.map((item, index) =>
                item ? (
                  <HomeMediaTile
                    key={`${item.id}-${index}`}
                    item={item}
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    ratio={null}
                    compact
                    showCost
                    showBadges
                    className={`h-full ${PRICING_GRID_CELLS[index]}`}
                  />
                ) : (
                  <div
                    key={index}
                    className={`relative h-full overflow-hidden rounded-sm sm:rounded-xl ${PRICING_GRID_CELLS[index]}`}
                  >
                    <MediaSkeleton />
                  </div>
                ),
              )}
            </div>
          </div>
          <SectionMore href="/explore" label={HOME_COPY.pricing.action} />
        </div>
      </div>
    </section>
  );
}
