import type { HeadingProps } from "@/components/page-header/types";

export type SectionHeaderProps = HeadingProps & {
  /** `display` is used for homepage feature sections. */
  size?: "default" | "display";
};
