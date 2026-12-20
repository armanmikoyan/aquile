import type { ModelVendor } from "@/lib/catalog/types";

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
