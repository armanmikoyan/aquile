-- Expands the Runware catalog with the most-used models across vendors, plus a
-- set of cheaper options. Names, summaries, sort order and selling prices are
-- ours; capabilities, upstream cost, vendor and availability come from
-- `npm run catalog:sync`, so every row starts inactive.
insert into public.generation_models (slug, name, summary, provider, provider_model_key, sort_order, active)
select v.slug, v.name, v.summary, 'runware', v.provider_model_key, v.sort_order, false
from (
  values
  ('kling-3-0-pro', 'Kling 3.0 Pro', 'Director-grade motion with sound and 4K detail.', 'klingai:kling-video@3-pro', 300),
  ('kling-3-0-standard', 'Kling 3.0 Standard', 'Balanced 1080p motion with native audio.', 'klingai:kling-video@3-standard', 310),
  ('kling-video-o1-pro', 'Kling O1 Pro', 'Reasoning-led edits and multi-shot control.', 'klingai:kling@o1', 320),
  ('kling-2-6-pro', 'Kling 2.6 Pro', 'Reliable cinematic motion with optional audio.', 'klingai:kling-video@2.6-pro', 330),
  ('kling-2-5-turbo-pro', 'Kling 2.5 Turbo Pro', 'Cinematic drafts at a low price.', 'klingai:6@1', 340),
  ('minimax-hailuo-2-3', 'Hailuo 2.3', 'Expressive character motion with strong physics.', 'minimax:4@1', 350),
  ('minimax-hailuo-02', 'Hailuo 02', 'Fast, affordable motion for social formats.', 'minimax:3@1', 360),
  ('minimax-h3-max', 'MiniMax H3 Max', 'Maximum-fidelity H3 motion with native sound.', 'minimax:h3@max', 370),
  ('wan-2-7', 'Wan 2.7', 'High-fidelity motion with audio and references.', 'alibaba:wan@2.7', 380),
  ('wan-2-6', 'Wan 2.6', 'Multimodal takes with sound and extension.', 'alibaba:wan@2.6', 390),
  ('seedance-1-0-pro', 'Seedance 1.0 Pro', 'Proven 1080p motion from ByteDance.', 'bytedance:2@1', 400),
  ('seedance-2-5-flash', 'Seedance 2.5 Flash', 'Seedance detail at faster turnaround.', 'bytedance:seedance@2.5-flash', 410),
  ('veo-3-1-fast', 'Veo 3.1 Fast', 'Google video with native audio, faster.', 'google:3@3', 420),
  ('veo-3-1-lite', 'Veo 3.1 Lite', 'Lightweight Veo for quick ideation.', 'google:veo@3.1-lite', 430),
  ('runway-gen-4-5', 'Runway Gen-4.5', 'Runway film-grade motion and camera control.', 'runway:1@2', 440),
  ('luma-ray-3-2', 'Ray3.2', 'Luma motion with strong world consistency.', 'luma:ray@3.2', 450),
  ('flux-3-1-video', 'FLUX 3.1 Video', 'Black Forest Labs motion with audio and edits.', 'bfl:flux@3.1-video', 460),
  ('pixverse-v6-max', 'PixVerse V6 Max', 'Stylised motion with audio at higher fidelity.', 'pixverse:pixverse@6-max', 470),
  ('vidu-q3-turbo', 'Vidu Q3 Turbo', 'Character-consistent video, faster takes.', 'vidu:4@2', 480),
  ('ltx-2-5-pro', 'LTX 2.5 Pro', 'High-fidelity LTX with audio and extension.', 'lightricks:ltx@2.5-pro', 490),
  ('nano-banana-pro', 'Nano Banana Pro', 'Google image generation and edits with reference control.', 'google:4@2', 500),
  ('nano-banana-2', 'Nano Banana 2', 'Fast everyday images with stronger text.', 'google:4@3', 510),
  ('flux-2-max', 'FLUX.2 Max', 'Maximum-detail stills from Black Forest Labs.', 'bfl:7@1', 520),
  ('flux-2-flex', 'FLUX.2 Flex', 'Flexible stills and edits with adjustable steps.', 'bfl:6@1', 530),
  ('flux-3-image', 'FLUX 3 Image', 'FLUX 3 stills with precise editing.', 'bfl:flux@3-image', 540),
  ('flux-1-kontext-max', 'FLUX.1 Kontext Max', 'Context-aware edits and restyling.', 'bfl:4@1', 550),
  ('ideogram-4-5', 'Ideogram 4.5', 'Typography-led images with clean edits.', 'ideogram:4.5@0', 560),
  ('ideogram-3-0', 'Ideogram 3.0', 'Reliable text rendering and design layouts.', 'ideogram:4@1', 570),
  ('seedream-5-0-flash', 'Seedream 5.0 Flash', 'Fast Seedream stills for high volume.', 'bytedance:seedream@5.0-flash', 580),
  ('seedream-4-5', 'Seedream 4.5', 'Balanced detail and reference control.', 'bytedance:seedream@4.5', 590),
  ('gpt-image-2-6-flare', 'GPT Image 2.6 Flare', 'OpenAI images with expressive lighting.', 'openai:gpt-image@2.6-flare', 600),
  ('qwen-image-3-0-pro', 'Qwen Image 3.0 Pro', 'Accurate prompt following and edits.', 'alibaba:qwen-image@3.0-pro', 610),
  ('qwen-image-2-1-pro', 'Qwen Image 2.1 Pro', 'Affordable stills with strong text.', 'alibaba:qwen-image@2.1-pro', 620),
  ('recraft-v4-1-pro', 'Recraft V4.1 Pro', 'Brand-ready stills and vectors.', 'recraft:v4.1-pro@0', 630),
  ('krea-3', 'Krea 3', 'Expressive stills and edits with fine control.', 'krea:krea@3', 640),
  ('krea-2-turbo', 'Krea 2 Turbo', 'Fast aesthetic stills.', 'krea:krea@2-turbo', 650),
  ('runway-gen-4-image', 'Runway Gen-4 Image', 'Consistent characters and product stills.', 'runway:4@1', 660),
  ('luma-uni-1', 'UNI-1', 'Luma stills with strong composition.', 'luma:uni@1', 670),
  ('z-image-turbo', 'Z-Image Turbo', 'Fast, low-cost image drafts.', 'runware:z-image@turbo', 680),
  ('kling-image-o3', 'Kling Image O3', 'Editorial stills with 8K detail.', 'klingai:kling-image@o3', 690)
) as v(slug, name, summary, provider_model_key, sort_order)
where not exists (
  select 1 from public.generation_models as existing
  where existing.provider = 'runware' and existing.provider_model_key = v.provider_model_key
)
on conflict (slug) do nothing;

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, prices.unit_price_micros, prices.pricing_rules::jsonb
from (
  values
    ('kling-3-0-pro', 235500, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3.5}}'),
    ('kling-3-0-standard', 150000, '{"resolution_multipliers": {"1080p": 1.5}}'),
    ('kling-video-o1-pro', 260000, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3.5}}'),
    ('kling-2-6-pro', 180000, '{"resolution_multipliers": {"1080p": 1.5}}'),
    ('kling-2-5-turbo-pro', 105000, '{}'),
    ('minimax-hailuo-2-3', 120000, '{"resolution_multipliers": {"1080p": 1.5}}'),
    ('minimax-hailuo-02', 90000, '{}'),
    ('minimax-h3-max', 200000, '{"resolution_multipliers": {"1080p": 1.5}, "audio_multiplier": 1.5}'),
    ('wan-2-7', 90000, '{"resolution_multipliers": {"720p": 2, "1080p": 4}}'),
    ('wan-2-6', 70000, '{"resolution_multipliers": {"720p": 2, "1080p": 4}}'),
    ('seedance-1-0-pro', 85000, '{"resolution_multipliers": {"720p": 2.15, "1080p": 5.5}}'),
    ('seedance-2-5-flash', 110000, '{"resolution_multipliers": {"720p": 2.25, "1080p": 5.92}}'),
    ('veo-3-1-fast', 150000, '{"resolution_multipliers": {"4K": 2}, "audio_multiplier": 2}'),
    ('veo-3-1-lite', 90000, '{"resolution_multipliers": {"4K": 2}}'),
    ('runway-gen-4-5', 200000, '{"resolution_multipliers": {"1080p": 1.5}}'),
    ('luma-ray-3-2', 150000, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3}}'),
    ('flux-3-1-video', 160000, '{"resolution_multipliers": {"1080p": 1.5}, "audio_multiplier": 1.5}'),
    ('pixverse-v6-max', 40000, '{"resolution_multipliers": {"720p": 1.82, "1080p": 3.64}}'),
    ('vidu-q3-turbo', 35000, '{"resolution_multipliers": {"720p": 2.22, "1080p": 2.67}}'),
    ('ltx-2-5-pro', 180000, '{"resolution_multipliers": {"1080p": 1.44, "2K": 2.11, "4K": 3.33}}'),
    ('nano-banana-pro', 80000, '{"resolution_multipliers": {"2K": 1.5, "4K": 3.38}}'),
    ('nano-banana-2', 60000, '{"resolution_multipliers": {"2K": 1.5, "4K": 3.38}}'),
    ('flux-2-max', 70000, '{"resolution_multipliers": {"2K": 2}}'),
    ('flux-2-flex', 50000, '{"resolution_multipliers": {"2K": 2}}'),
    ('flux-3-image', 50000, '{"resolution_multipliers": {"2K": 2, "4K": 4}}'),
    ('flux-1-kontext-max', 80000, '{}'),
    ('ideogram-4-5', 45000, '{"resolution_multipliers": {"4K": 2}}'),
    ('ideogram-3-0', 30000, '{}'),
    ('seedream-5-0-flash', 25000, '{"resolution_multipliers": {"2K": 1.75}}'),
    ('seedream-4-5', 30000, '{"resolution_multipliers": {"2K": 1.75, "4K": 3.95}}'),
    ('gpt-image-2-6-flare', 64650, '{}'),
    ('qwen-image-3-0-pro', 50000, '{"resolution_multipliers": {"2K": 1.5}}'),
    ('qwen-image-2-1-pro', 40000, '{}'),
    ('recraft-v4-1-pro', 60000, '{}'),
    ('krea-3', 45000, '{}'),
    ('krea-2-turbo', 30000, '{}'),
    ('runway-gen-4-image', 50000, '{}'),
    ('luma-uni-1', 40000, '{"resolution_multipliers": {"2K": 1.5}}'),
    ('z-image-turbo', 15000, '{}'),
    ('kling-image-o3', 90000, '{"resolution_multipliers": {"4K": 1.49, "8K": 2.49}}')
) as prices (slug, unit_price_micros, pricing_rules)
join public.generation_models as models on models.slug = prices.slug
on conflict (model_id) do nothing;
