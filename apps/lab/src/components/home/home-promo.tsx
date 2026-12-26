import Image from "next/image";
import { Link } from "@/components/link";
import { ModelBadge } from "@/components/model/model-badge";
import { ModelMark } from "@/components/model/model-mark";
import type { ModelOption } from "@/lib/catalog/types";
import { HOME_COPY, TOP_MODEL_SLUGS } from "./constants";
import type { HomePromoProps } from "./types";
import { HomeModelCarousel } from "./home-model-carousel";

function topModels(models: readonly ModelOption[]) {
  const picks = TOP_MODEL_SLUGS.flatMap((slug) => models.find((model) => model.slug === slug) ?? []);
  if (picks.length >= TOP_MODEL_SLUGS.length) return picks;

  const rest = models.filter((model) => !picks.includes(model));
  return [...picks, ...rest].slice(0, TOP_MODEL_SLUGS.length);
}

function resolutionBadge(model: ModelOption) {
  const highest = model.capabilities.resolutions.at(-1);
  if (!highest || !/k$/i.test(highest) || Number.parseInt(highest, 10) < 4) return null;
  return highest.toUpperCase();
}

function ModelCard({ model }: { model: ModelOption }) {
  const mode = model.capabilities.modes[0] ?? "video";
  const badge = model.badge ?? resolutionBadge(model);

  return (
    <Link
      href={`/create/${mode}?model=${model.slug}`}
      className="group flex min-w-0 max-sm:basis-full shrink-0 snap-start snap-always flex-col rounded-xl bg-surface p-3 lg:px-2 lg:py-1.5 @min-[74rem]:p-3 transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none max-lg:focus-visible:ring-inset"
    >
      <div className="flex items-center gap-x-2 lg:gap-x-1 @min-[74rem]:flex-wrap @min-[74rem]:gap-y-0.5">
        <ModelMark
          vendor={model.vendor}
          size="lg"
          className="size-5 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
        />
        <h3 className="min-w-0 flex-1 text-base leading-tight tracking-[-0.03em] text-foreground lg:text-label @min-[74rem]:order-last @min-[74rem]:basis-full @min-[74rem]:text-base">
          {model.displayName}
        </h3>
        {badge ? <ModelBadge label={badge} /> : null}
      </div>
      <p className="mt-1 @min-[74rem]:mt-0.5 text-2xs leading-4 text-muted-foreground">{model.summary}</p>
    </Link>
  );
}

export function HomePromo({ models }: HomePromoProps) {
  const { promo } = HOME_COPY;
  const featured = topModels(models);

  return (
    <section aria-labelledby="home-promo-title" className="@container px-page pt-3 sm:pt-5">
      <h2 id="home-promo-title" className="sr-only">
        {promo.title}
      </h2>
      <div className="grid gap-2 sm:grid-cols-[11fr_9fr] lg:grid-cols-[clamp(20rem,32%,24rem)_minmax(0,1fr)]">
        <Link
          href="/pricing"
          aria-label={promo.action}
          className="relative block min-w-0 overflow-hidden rounded-2xl bg-background lg:rounded-xl focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none focus-visible:ring-inset"
        >
          <Image
            src={promo.bannerSrc}
            alt=""
            width={promo.bannerWidth}
            height={promo.bannerHeight}
            sizes="(min-width: 1024px) 32vw, (min-width: 640px) 55vw, 100vw"
            unoptimized
            className="h-auto w-full object-contain lg:rounded-xl"
          />
        </Link>

        <HomeModelCarousel names={featured.map((model) => model.displayName)}>
          {featured.map((model) => (
            <ModelCard key={model.id} model={model} />
          ))}
        </HomeModelCarousel>
      </div>
    </section>
  );
}
