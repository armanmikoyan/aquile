import Image from "next/image";
import { Link } from "@/components/link";
import { MODEL_BADGE_TONES } from "@/components/model/constants";
import { ModelMark } from "@/components/model/model-mark";
import { cn } from "cn";
import type { ModelOption } from "@/lib/catalog/types";
import { HOME_COPY, TOP_MODEL_SLUGS } from "./constants";
import type { HomePromoProps } from "./types";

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
      className="group flex min-h-33 min-w-[68%] snap-start flex-col rounded-xl bg-surface p-3 transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none sm:min-w-64 lg:min-w-0"
    >
      <div className="flex items-start justify-between gap-2">
        <ModelMark
          vendor={model.vendor}
          size="lg"
          className="transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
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
      <div className="mt-auto pt-4">
        <h3 className="truncate text-base leading-tight tracking-[-0.03em] text-foreground">{model.displayName}</h3>
        <p className="mt-1 line-clamp-2 text-2xs leading-relaxed text-muted-foreground">{model.summary}</p>
      </div>
    </Link>
  );
}

export function HomePromo({ models }: HomePromoProps) {
  const { promo } = HOME_COPY;
  const featured = topModels(models);

  return (
    <section aria-labelledby="home-promo-title" className="px-3 pt-3 sm:px-5 sm:pt-5">
      <h2 id="home-promo-title" className="sr-only">
        {promo.title}
      </h2>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)]">
        <Link
          href="/pricing"
          aria-label={promo.action}
          className="relative block self-center overflow-hidden rounded-2xl bg-background focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:outline-none focus-visible:ring-inset"
        >
          <Image
            src={promo.bannerSrc}
            alt=""
            width={promo.bannerWidth}
            height={promo.bannerHeight}
            sizes="(min-width: 1024px) 32vw, 100vw"
            unoptimized
            className="h-auto w-full object-contain"
          />
        </Link>

        <div
          aria-label="Top models"
          className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 no-scrollbar sm:mx-0 sm:px-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0"
        >
          {featured.map((model) => (
            <ModelCard key={model.id} model={model} />
          ))}
        </div>
      </div>
    </section>
  );
}
