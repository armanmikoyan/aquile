"use client";

import { Link } from "@/components/link";
import { StudioLink } from "@/components/page-header/studio-link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/ui/button";
import { ASSETS_COPY } from "./constants";

export function AssetsHeader({ picking = false }: { picking?: boolean }) {
  return (
    <PageHeader
      title={ASSETS_COPY.title}
      description={picking ? ASSETS_COPY.pickDescription : ASSETS_COPY.description}
      action={
        picking ? (
          <Button asChild variant="subtle" size="cta-xs">
            <Link href="/">{ASSETS_COPY.pickCancel}</Link>
          </Button>
        ) : (
          <StudioLink />
        )
      }
    />
  );
}
