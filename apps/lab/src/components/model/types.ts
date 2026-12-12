import type { ReactNode } from "react";
import type { ModelVendor } from "@/components/studio/types";

export type ModelMarkSize = "sm" | "md" | "lg";

export type ModelLogoProps = {
  vendor: ModelVendor | null;
  className?: string;
};

export type ModelMarkProps = {
  vendor: ModelVendor | null;
  size?: ModelMarkSize;
  plain?: boolean;
  className?: string;
};

export type ModelOptionProps = {
  vendor: ModelVendor | null;
  name: string;
  /** Rate or price, rendered as a chip under the name. */
  price?: ReactNode;
  markSize?: ModelMarkSize;
};
