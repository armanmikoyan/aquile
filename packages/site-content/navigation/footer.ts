import type { SiteEntries } from "../types";

export const footer = {
  groups: [
    {
      title: "Create",
      links: [
        { label: "Video studio", href: "/create/video" },
        { label: "Image studio", href: "/create/image" },
        { label: "Audio studio", href: "/create/audio" },
        { label: "Explore", href: "/explore" },
        { label: "Assets", href: "/assets" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "Pricing", href: "/pricing" },
        { label: "Billing", href: "/settings/billing" },
        { label: "Settings", href: "/settings/account" },
        { label: "Help", href: "/help" },
      ],
    },
  ],
  copy: {
    description: "Images and motion in one studio. No subscription, no seat count, no expiring balance.",
    status: "All systems operational",
    copyright: "© 2026 Aquile.ai. All frames reserved.",
    terms: "Terms",
    privacy: "Privacy",
    payg: "Pay as you go",
  },
} satisfies NonNullable<SiteEntries["footer"]>;
