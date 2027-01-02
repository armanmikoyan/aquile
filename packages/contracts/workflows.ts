export const speechVoices = [
  { value: "English_expressive_narrator", label: "Expressive narrator" },
  { value: "English_radiant_girl", label: "Radiant girl" },
  { value: "English_magnetic_voiced_man", label: "Magnetic voice" },
  { value: "English_compelling_lady1", label: "Compelling lady" },
] as const;

// Kling charges for five-second audio blocks through ten seconds, then by the second.
export function billableSeconds(slug: string, seconds: number) {
  if (slug === "kling-lip-sync" && seconds > 0 && seconds <= 10) return Math.ceil(seconds / 5) * 5;
  return seconds;
}
