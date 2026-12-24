import { Link } from "@/components/link";
import { ArrowDownIcon as ArrowDown, ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { SectionHeader } from "@/components/section-header";
import { PageShell } from "@/ui/page-shell";
import { Button } from "@/ui/button";
import { CheckList } from "@/ui/check-list";
import { PRICING_COPY, PRICING_POINTS } from "./constants";
import { PricingFaq } from "./pricing-faq";
import { PricingModelRates } from "./pricing-model-rates";
import { PricingTopUps } from "./pricing-top-ups";

import type { PricingModelsProps, TopUpPack } from "./types";

export function Pricing({
  topUpPacks,
  models,
  paddleClientToken,
  paddleEnvironment,
}: PricingModelsProps & { topUpPacks?: TopUpPack[] }) {
  return (
    <PageShell>
      <section className="flex flex-col justify-between gap-4 sm:gap-5 lg:flex-row lg:items-end">
        <div className="max-w-192">
          <h1 className="page-title text-balance">
            {PRICING_COPY.hero.titleBefore}
            {PRICING_COPY.hero.titleAccent}
            {PRICING_COPY.hero.titleAfter}
          </h1>
          <p className="mt-1.5 max-w-xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {PRICING_COPY.hero.description}
          </p>
          <CheckList items={PRICING_POINTS} className="mt-3 items-center" />
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 max-[23rem]:flex-col max-[23rem]:items-stretch">
          <Button asChild variant="line" size="cta">
            <Link href="/create/video">
              {PRICING_COPY.hero.primaryAction}
              <ArrowRight weight="bold" className="size-3.5" />
            </Link>
          </Button>
          <Button asChild variant="line" size="cta">
            <a href="#model-rates">
              {PRICING_COPY.hero.secondaryAction}
              <ArrowDown weight="bold" className="size-3.5" />
            </a>
          </Button>
        </div>
      </section>

      <section id="top-ups" className="@container/packs mt-6 sm:mt-8 lg:mt-12 scroll-mt-20">
        <PricingTopUps
          packs={topUpPacks}
          models={models}
          paddleClientToken={paddleClientToken}
          paddleEnvironment={paddleEnvironment}
        />
      </section>

      <div id="model-rates" className="mt-6 sm:mt-8 lg:mt-12 scroll-mt-20">
        <PricingModelRates models={models} />
      </div>

      <section className="mt-6 sm:mt-8 lg:mt-12">
        <SectionHeader title={PRICING_COPY.faq.title} description={PRICING_COPY.faq.description} />
        <PricingFaq />
      </section>
    </PageShell>
  );
}
