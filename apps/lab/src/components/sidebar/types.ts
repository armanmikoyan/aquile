import type { ElementType, ReactElement, ReactNode, RefObject } from "react";
import type { SiteSidebarEntry } from "@/lib/site/types";

export type SidebarItemProps = {
  label: string;
  href: string;
  icon: ElementType;
  iconClassName?: string;
  active: boolean;
  expanded: boolean;
  rail: boolean;
  onNavigate?: () => void;
  onHover?: (item: HTMLElement) => void;
};

export type RailTooltipProps = {
  expanded: boolean;
  label: string;
  children: ReactElement;
};

export type AccountMenuProps = {
  side: "top" | "right";
  align: "start" | "end";
  email: string | null;
  avatarUrl?: string | null;
  balance?: number;
  accountLinks?: NavLink[];
  onSignOut: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  pending?: boolean;
};

export type AccountAvatarProps = {
  avatarUrl?: string | null;
  variant?: "user" | "loading" | "login";
  balance?: number;
};

export type AccountRowLabelProps = {
  children: ReactNode;
  visible?: boolean;
  tone?: "strong" | "inherit";
};

export type SidebarProps = Pick<SidebarToggleProps, "expanded" | "onToggle"> & {
  config?: SiteSidebarEntry | null;
  balance?: number;
};

export type SidebarBodyProps = Pick<SidebarProps, "expanded" | "config" | "balance"> & {
  showToggle?: boolean;
  onNavigate?: () => void;
  inlineAccount?: boolean;
};

export type MobileSidebarProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
  config?: SiteSidebarEntry | null;
  balance?: number;
};

export type NavLink = Pick<SidebarItemProps, "label" | "href" | "icon" | "iconClassName">;

export type PricingIconProps = {
  className?: string;
  strokeWidth?: number;
  weight?: "regular" | "bold";
};

export type SidebarExpandedState = {
  expanded: boolean;
  showToggle: boolean;
};

export type SidebarToggleProps = Pick<SidebarExpandedState, "expanded"> & {
  onToggle: () => void;
};

export type SidebarNewGenerationProps = SidebarExpandedState & {
  onNavigate?: () => void;
};

export type SidebarLinksProps = {
  links: NavLink[];
  expanded: boolean;
  rail: boolean;
  isActive: (href: string) => boolean;
  onNavigate?: () => void;
};

export type SidebarInlineAccountProps = {
  onNavigate?: () => void;
  balance?: number;
  accountLinks?: NavLink[];
};

export type SidebarInlinePaneProps = {
  pending: boolean;
  balance?: number;
  accountLinks?: NavLink[];
  onNavigate?: () => void;
  onSignOut: () => void;
};

export type SidebarAccountTriggerProps = SidebarExpandedState & {
  balance?: number;
  accountLinks?: NavLink[];
};

export type MobileSidebarPanelProps = {
  panelRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  config?: SiteSidebarEntry | null;
  balance?: number;
};
