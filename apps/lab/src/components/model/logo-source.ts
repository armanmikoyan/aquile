// SVG sources and licensing are recorded in public/logos/models/NOTICE.txt.
const logos = new Map([
  ["Alibaba", "alibaba"],
  ["Black Forest Labs", "black-forest-labs"],
  ["ByteDance", "bytedance"],
  ["Fish Audio", "fish-audio"],
  ["Google", "google"],
  ["Kling AI", "klingai"],
  ["Krea", "krea"],
  ["Lightricks", "lightricks"],
  ["Luma", "luma"],
  ["Meta", "meta"],
  ["MiniMax", "minimax"],
  ["Mirelo", "mirelo"],
  ["PixVerse", "pixverse"],
  ["Recraft", "recraft"],
  ["Runway", "runway"],
  ["Vidu", "vidu"],
  ["xAI", "xai"],
]);

export function modelLogoSource(vendor?: string, fallback?: string | null) {
  const slug = vendor && logos.get(vendor);
  return slug ? `/logos/models/${slug}.svg` : fallback;
}
