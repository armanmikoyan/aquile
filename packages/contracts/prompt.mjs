// Runware RequestBody.items positivePrompt and conditional allOf rules.
// Aquile accepts at most 4000 UTF-16 units before provider normalization.
const two = new Set([
  "kling-3-0-pro",
  "minimax-h3",
  "ltx-2-5-fast",
  "ltx-2-5-pro",
  "vidu-q3",
  "mirelo-sfx-1-5",
  "ace-step-v1-5-turbo",
  "flux-3-image",
]);
const limits = new Map([
  ["runway-gen-4-5", 1000],
  ["vidu-q3", 2000],
  ["minimax-music-2-6", 2000],
  ["kling-3-0-pro", 2500],
  ["kling-image-o3", 2500],
  ["happyhorse-1-1", 2500],
  ["fish-audio-s2-1-pro", 3000],
  ["mirelo-sfx-1-5", 3000],
  ["ace-step-v1-5-turbo", 3000],
]);

export function promptRules(slug, task, inputs, text) {
  if (task === "upscale")
    return { required: false, error: text?.trim() ? "Upscaling does not accept a prompt." : null };
  const seedance = slug.startsWith("seedance");
  const veo = slug.startsWith("veo-");
  const frame = inputs.some((i) => i.role === "first_frame" || i.role === "last_frame");
  const reference = inputs.some((i) => i.role === "reference_image");
  const optional =
    (seedance && inputs.length > 0 && !(task === "video_to_video" && reference)) ||
    (slug.startsWith("wan-3-") && (frame || reference)) ||
    (frame && !reference && /^(kling-4-|happyhorse-|wan-2-7|runway-gen-4-5)/.test(slug));
  const required = task === "character_swap" || !optional;
  const min = slug.startsWith("nano-banana")
    ? 3
    : seedance || veo || slug.startsWith("wan-3-") || two.has(slug)
      ? 2
      : 1;
  const max = veo ? 3000 : (limits.get(slug) ?? 4000);
  const raw = text?.trim() ?? "";
  const edit = task === "video_to_video" || task === "character_swap";
  const handle = seedance
    ? "@$1$2"
    : edit && slug.startsWith("kling-4-0")
      ? "<<<$1_$2>>>"
      : (edit && slug.startsWith("happywan")) || (task === "image_to_image" && reference)
        ? "$1 $2"
        : " ";
  const normalized =
    task === "text_to_speech"
      ? raw
      : raw
          .replace(/@(Image|Video|Audio)\s+(\d+)\b/gi, handle)
          .replace(/\s+/g, " ")
          .trim();
  const length = Array.from(normalized).length;
  let error = null;
  if (raw.length > 4000 || length > max) error = `Use at most ${max} characters.`;
  else if (required && !length) error = "Enter a prompt.";
  else if (length && length < min) error = `Enter at least ${min} characters.`;
  return { required, error };
}
export function inputSizing(slug, inputs) {
  const frame = inputs.some((i) => i.role === "first_frame" || i.role === "last_frame");
  const video = inputs.some((i) => i.role === "source_video");
  if ((video && /^(veo-|muse-video-)/.test(slug)) || (frame && slug === "kling-3-0-pro")) return "source";
  if (
    (video && /^(seedance|happywan|kling-4-0)/.test(slug)) ||
    (frame && /^(seedance|veo-|kling-4-|minimax-h3|happyhorse-|wan-2-7|pixverse-)/.test(slug)) ||
    (inputs.length && slug === "pixverse-v6")
  )
    return "resolution";
  return "dimensions";
}
