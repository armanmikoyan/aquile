import type { Ref } from "react";
import type { Icon as LucideIcon } from "@phosphor-icons/react";
import type { MediaItem } from "@/lib/media/types";
import type { SiteNavFeatureSeed, SiteNavModelSeed } from "@/lib/site/types";
import type { useMegaMenu } from "./hooks";

export type OnCloseProps = {
  onClose: () => void;
};

export type Notification = {
  id: string;
  generationId: string;
  type: string;
  readAt: string | null;
  createdAt: string;
};

type FeaturePreview =
  | "text_to_image"
  | "image_to_image"
  | "upscale"
  | "text_to_video"
  | "video_to_video"
  | "character_swap";
export type MenuFeatureSeed = SiteNavFeatureSeed & { preview?: FeaturePreview };

export type MenuFeature = {
  preview?: FeaturePreview;
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

export type MenuModel = {
  name: string;
  slug: string;
  badge?: string;
  vendor?: string;
  logo?: string;
  description?: string;
};

export type SerializedMegaMenu = {
  pending?: boolean;
  key: string;
  label: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  features: MenuFeatureSeed[];
  models?: SiteNavModelSeed[];
  previews: MediaItem[];
};

export type MegaMenu = {
  pending?: boolean;
  key: string;
  label: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  features: MenuFeature[];
  models: MenuModel[];
  previews: MediaItem[];
};

export type MegaMenuCloseProps = {
  menu: MegaMenu;
  onClose: () => void;
};

export type MegaMenuPanelProps = MegaMenuCloseProps & {
  menus: MegaMenu[];
  left: number;
  width: number;
  onHold: () => void;
};

export type TopNavProps = {
  onOpenMenu: () => void;
  menuButtonRef?: Ref<HTMLButtonElement>;
  menus?: SerializedMegaMenu[];
  notifications?: Notification[];
};

export type MegaMenuExpandedProps = {
  expanded?: boolean;
  onToggle?: () => void;
  onHold?: () => void;
};

export type MegaMenuFeaturesProps = OnCloseProps &
  MegaMenuExpandedProps & {
    features: MenuFeature[];
  };

export type MegaMenuModelsProps = OnCloseProps &
  MegaMenuExpandedProps & {
    mode: string;
    models: MenuModel[];
    onModelHover?: (model: MenuModel | null, element?: HTMLElement | null) => void;
  };

export type MegaMenuPreviewsProps = OnCloseProps & {
  previews: MediaItem[];
  features: MenuFeature[];
  /** Only the visible menu plays clips; the stacked hidden menus stay on posters. */
  active: boolean;
};

export type MegaMenuControls = ReturnType<typeof useMegaMenu>;

export type NavMenuLinksProps = {
  menus: MegaMenu[];
  menu: MegaMenuControls;
};
