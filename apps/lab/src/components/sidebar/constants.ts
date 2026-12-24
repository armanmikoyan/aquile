import {
  CoinsIcon as Coins,
  QuestionIcon as CircleHelp,
  CompassIcon as Compass,
  FilmSlateIcon as Film,
  FolderOpenIcon as FolderOpen,
  HeartIcon as Heart,
  GearIcon as Settings,
} from "@phosphor-icons/react/ssr";
import type { NavLink } from "./types";

export const SIDEBAR_ICONS: Record<string, { icon: NavLink["icon"]; iconClassName?: string }> = {
  film: { icon: Film },
  compass: { icon: Compass },
  "folder-open": { icon: FolderOpen },
  heart: { icon: Heart },
  pricing: {
    icon: Coins,
    iconClassName:
      "text-brand-secondary transition-[filter] duration-200 group-hover:brightness-[1.2] motion-reduce:transition-none",
  },
  "circle-help": { icon: CircleHelp },
  settings: { icon: Settings },
};

export const EXIT_MS = 220;

export const CTA_BEVEL = "inset 0 -0.1875rem 0 0 rgba(0, 0, 0, 0.43)";

export const ACCOUNT_MENU_CLOSE_DELAY_MS = 160;

export const BALANCE_RING_FULL_USD = 1000;
export const ACCOUNT_REWARD_LIFETIME_MS = 10000;

export const ACCOUNT_PANE_ITEM_CLASS =
  "flex h-8 items-center gap-2 rounded-sm px-2 text-xs leading-[1.125rem] font-semibold text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground";

export const AVATAR_PLACEHOLDER_CLASS = "size-7 shrink-0 rounded-full bg-surface-raised";
/** Plain circular avatar. The signed-in state is carried by the row chip, not the mark. */
export const AVATAR_FRAME_CLASS = "size-7 shrink-0 overflow-hidden rounded-full";

export const ACCOUNT_CREDITS_DOTS = 20;

export const ACCOUNT_CREDITS_COPY = {
  title: "Credits",
  unavailable: "Unavailable",
  left: "left",
  topUp: "Top up credit",
  action: "Get",
};

export const ACCOUNT_MENU_COPY = {
  account: "Account",
  login: "Log in",
  signOut: "Sign out",
  signedOut: "Not signed in",
};

export const SIDEBAR_COPY = {
  newGeneration: "New generation",
  studio: "Studio",
  library: "Library",
  navigation: "Navigation",
  closeNavigation: "Close navigation",
  accountMenu: "Account menu",
  collapse: "Collapse sidebar",
  expand: "Expand sidebar",
};

export const PRIMARY_LINKS: NavLink[] = [
  { label: "Create", href: "/create/video", icon: Film },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "Assets", href: "/assets", icon: FolderOpen },
  { label: "Favorites", href: "/favorites", icon: Heart },
];

export const SECONDARY_LINKS: NavLink[] = [
  {
    label: "Pricing",
    href: "/pricing",
    icon: Coins,
    iconClassName:
      "text-brand-secondary transition-[filter] duration-200 group-hover:brightness-[1.2] motion-reduce:transition-none",
  },
  { label: "Help", href: "/help", icon: CircleHelp },
];

export const ACCOUNT_LINKS: NavLink[] = [{ label: "Settings", href: "/settings/account", icon: Settings }];
