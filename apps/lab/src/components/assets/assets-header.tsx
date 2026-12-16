"use client";

import { PageHeader } from "@/components/page-header";
import { ASSETS_COPY } from "./constants";

export function AssetsHeader() {
  return <PageHeader title={ASSETS_COPY.title} description={ASSETS_COPY.description} />;
}
