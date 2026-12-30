"use client";

import { Faq } from "@/components/faq";
import { PRICING_FAQS } from "./constants";

export function PricingFaq() {
  return <Faq items={PRICING_FAQS} columns={2} className="mt-3" />;
}
