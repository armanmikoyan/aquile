import type { SiteEntries } from "../types";

export const pricing = {
  topUpPacks: [
    { id: "five", price: 5, note: "A few shots", accent: "#66fcfc" },
    { id: "fifty", price: 50, note: "Viral reels every day", accent: "#00fafa", popular: true },
    { id: "two-fifty", price: 250, note: "Ad campaign", accent: "#00e0e0" },
    { id: "thousand", price: 1000, note: "Full production", accent: "#00c8c8" },
    { id: "five-thousand", price: 5000, note: "Full movie", accent: "#22d3ee" },
    { id: "ten-thousand", price: 10000, note: "Billionaire era", accent: "#38bdf8" },
  ],
} satisfies NonNullable<SiteEntries["pricing"]>;
