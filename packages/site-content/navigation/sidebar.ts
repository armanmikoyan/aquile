import type { SiteEntries } from "../types";

export const sidebar = {
  primaryLinks: [
    { label: "Create", href: "/create/video", icon: "film" },
    { label: "Explore", href: "/explore", icon: "compass" },
    { label: "Assets", href: "/assets", icon: "folder-open" },
    { label: "Favorites", href: "/favorites", icon: "heart" },
  ],
  secondaryLinks: [
    { label: "Pricing", href: "/pricing", icon: "pricing" },
    { label: "Help", href: "/help", icon: "circle-help" },
  ],
  accountLinks: [{ label: "Settings", href: "/settings/account", icon: "settings" }],
} satisfies NonNullable<SiteEntries["sidebar"]>;
