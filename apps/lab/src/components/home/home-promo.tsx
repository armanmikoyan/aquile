import Image from "next/image";
import { Link } from "@/components/link";
import { MODEL_BADGE_TONES } from "@/components/model/constants";
import { ModelMark } from "@/components/model/model-mark";
import { cn } from "cn";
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
      className="group flex min-h-33 lg:min-h-27 min-w-0 basis-full shrink-0 snap-start snap-always flex-col rounded-xl bg-surface p-3 transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none max-lg:focus-visible:ring-inset"
    >
      <div className="flex items-center justify-between gap-2">
        <ModelMark
          vendor={model.vendor}
          size="lg"
          className="lg:size-5 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
        />
        {badge ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-2xs font-medium",
              MODEL_BADGE_TONES[badge] ?? "bg-brand/12 text-brand",
            )}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <div className="mt-auto pt-4 lg:pt-1">
        <h3 className="truncate text-base leading-tight tracking-[-0.03em] text-foreground">{model.displayName}</h3>
        <p className="mt-1 lg:min-h-[2lh] line-clamp-2 text-2xs leading-relaxed text-muted-foreground">
          {model.summary}
        </p>
      </div>
    </Link>
  );
}

export function HomePromo({ models }: HomePromoProps) {
  const { promo } = HOME_COPY;
  const featured = topModels(models);

  return (
    <section aria-labelledby="home-promo-title" className="px-page pt-3 sm:pt-5">
      <h2 id="home-promo-title" className="sr-only">
        {promo.title}
      </h2>
      <div className="grid gap-2 lg:grid-cols-[min(36%,25.5rem)_minmax(0,1fr)]">
        <Link
          href="/pricing"
          aria-label={promo.action}
          className="relative block self-stretch overflow-hidden rounded-2xl bg-background lg:rounded-xl focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none focus-visible:ring-inset"
        >
          <Image
            src={promo.bannerSrc}
            alt=""
            width={promo.bannerWidth}
            height={promo.bannerHeight}
            sizes="(min-width: 1024px) 36vw, 100vw"
            unoptimized
            className="h-auto w-full object-contain lg:absolute lg:inset-0 lg:m-auto lg:max-h-full lg:rounded-xl"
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
