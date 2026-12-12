-- Curates the catalog to the models Higgsfield and Sume surface as flagships.
-- Rows discovered from Runware use AIR-derived slugs, so every curated model
-- is matched by its provider key and renamed to our slug. Selling prices are
-- attached by model id, and only this popular set stays active: older and
-- utility models remain in the table but are no longer offered.
create temporary table popular_catalog (
  slug text not null,
  name text not null,
  summary text not null,
  provider_model_key text not null,
  sort_order int not null,
  unit_price_micros bigint not null,
  pricing_rules text not null
) on commit drop;

insert into popular_catalog (slug, name, summary, provider_model_key, sort_order, unit_price_micros, pricing_rules)
values
  ('nano-banana-3', 'Nano Banana 3', 'Google image generation and edits up to 8K.', 'google:gemini-nano-banana@3', 90, 50400, '{"resolution_multipliers": {"2K": 1.5, "4K": 3.38, "8K": 10.13}}'),
  ('seedream-5-5', 'Seedream 5.5', 'Detailed stills and edits from ByteDance.', 'bytedance:seedream@5.5', 100, 30000, '{"resolution_multipliers": {"2K": 1.75, "4K": 3.95}}'),
  ('gpt-image-2-6-sunburst', 'GPT Image 2.6 Sunburst', 'OpenAI images with strong text and layout.', 'openai:gpt-image@2.6-sunburst', 110, 64650, '{}'),
  ('flux-3-1-image', 'FLUX 3.1 Image', 'High-fidelity stills and edits from Black Forest Labs.', 'bfl:flux@3.1-image', 120, 45000, '{"resolution_multipliers": {"1.5K": 1.4, "2K": 2, "2.5K": 4.33, "3.5K": 6.77, "4K": 9.33}}'),
  ('ideogram-4-6', 'Ideogram 4.6', 'Typography-led images and precise edits.', 'ideogram:4.6@0', 130, 45000, '{"resolution_multipliers": {"4K": 2}}'),
  ('kling-image-4-0', 'Kling Image 4.0', 'Product and editorial stills up to 8K.', 'klingai:kling-image@4.0', 140, 94500, '{"resolution_multipliers": {"4K": 1.49, "8K": 2.49}}'),
  ('nano-banana-2-1', 'Nano Banana 2.1', 'Fast everyday images with reference control.', 'google:nano-banana@2.1', 150, 50400, '{"resolution_multipliers": {"2K": 1.5, "4K": 2.25}}'),
  ('seedream-5-0-pro', 'Seedream 5.0 Pro', 'High-detail stills and edits from ByteDance.', 'bytedance:seedream@5.0-pro', 170, 48150, '{"resolution_multipliers": {"2K": 2}}'),
  ('flux-2-pro', 'FLUX 2 Pro', 'Precise, high-fidelity images from Black Forest Labs.', 'bfl:5@1', 180, 30000, '{}'),
  ('recraft-v4-1', 'Recraft V4.1', 'Design-led stills, vectors and brand assets.', 'recraft:v4.1@0', 190, 35000, '{}'),
  ('qwen-image-3-0', 'Qwen Image 3.0', 'Affordable stills with strong prompt following.', 'alibaba:qwen-image@3.0', 160, 45000, '{}'),
  ('grok-imagine-image-2-0', 'Grok Imagine Image 2.0', 'Fast, expressive images from xAI.', 'xai:grok-imagine@image-2.0', 200, 40000, '{"resolution_multipliers": {"2K": 1.5}}'),
  ('nano-banana-pro', 'Nano Banana Pro', 'Precise images and edits up to 4K.', 'google:4@2', 60, 80000, '{"resolution_multipliers": {"2K": 1.5, "4K": 3.38}}'),
  ('nano-banana-2', 'Nano Banana 2', 'Fast everyday images from 0.5K to 4K.', 'google:4@3', 70, 60000, '{"resolution_multipliers": {"2K": 1.5, "4K": 3.38}}'),
  ('flux-2-max', 'FLUX.2 Max', 'Maximum-detail stills from Black Forest Labs.', 'bfl:7@1', 520, 70000, '{"resolution_multipliers": {"2K": 2}}'),
  ('flux-3-image', 'FLUX 3 Image', 'FLUX 3 stills with precise editing.', 'bfl:flux@3-image', 540, 50000, '{"resolution_multipliers": {"2K": 2, "4K": 4}}'),
  ('ideogram-4-5', 'Ideogram 4.5', 'Typography-led images with clean edits.', 'ideogram:4.5@0', 560, 45000, '{"resolution_multipliers": {"4K": 2}}'),
  ('seedream-5-0-flash', 'Seedream 5.0 Flash', 'Fast Seedream stills for high volume.', 'bytedance:seedream@5.0-flash', 580, 25000, '{"resolution_multipliers": {"2K": 1.75}}'),
  ('gpt-image-2-6-flare', 'GPT Image 2.6 Flare', 'OpenAI images with expressive lighting.', 'openai:gpt-image@2.6-flare', 600, 64650, '{}'),
  ('krea-3', 'Krea 3', 'Expressive stills and edits with fine control.', 'krea:krea@3', 640, 45000, '{}'),
  ('qwen-image-3-0-pro', 'Qwen Image 3.0 Pro', 'Accurate prompt following and edits.', 'alibaba:qwen-image@3.0-pro', 610, 50000, '{"resolution_multipliers": {"2K": 1.5}}'),
  ('kling-image-o3', 'Kling Image O3', 'Editorial stills with 8K detail.', 'klingai:kling-image@o3', 690, 90000, '{"resolution_multipliers": {"4K": 1.49, "8K": 2.49}}'),
  ('seedance-2-5', 'Seedance 2.5', 'Long multimodal takes with native audio and precise edits.', 'bytedance:seedance@2.5', 10, 155490, '{"resolution_multipliers": {"720p": 2.25, "1080p": 5.92, "4k": 8.89}}'),
  ('kling-4-0', 'Kling 4.0', 'Cinematic motion with native audio and 4K output.', 'klingai:kling-video@4.0', 20, 235500, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3.5}}'),
  ('wan-3-0', 'Wan 3.0', 'Multi-shot video with sound, references and extension.', 'alibaba:wan@3.0', 30, 75000, '{"resolution_multipliers": {"720p": 2, "1080p": 4}}'),
  ('veo-3-1', 'Veo 3.1', 'Google video with native audio and film-grade detail.', 'google:3@2', 40, 300000, '{"resolution_multipliers": {"4K": 2}, "audio_multiplier": 2}'),
  ('minimax-h3', 'MiniMax H3', 'Fast, reference-driven video with native sound.', 'minimax:h3@0', 50, 120000, '{"resolution_multipliers": {"2K": 1.63}}'),
  ('happywan', 'HappyWan', 'Playful motion and expressive character video.', 'alibaba:happywan@0', 60, 75000, '{"resolution_multipliers": {"720p": 2, "1080p": 4}}'),
  ('grok-video-1-5', 'Grok Imagine Video 1.5', 'Quick ideation video with audio and image starts.', 'xai:grok-imagine@video-1.5', 70, 120000, '{"resolution_multipliers": {"720p": 1.75, "1080p": 3.13}}'),
  ('ltx-2-5-fast', 'LTX 2.5 Fast', 'Low-cost drafts with audio and high frame rates.', 'lightricks:ltx@2.5-fast', 80, 135000, '{"resolution_multipliers": {"1080p": 1.44, "2K": 2.11, "4K": 3.33}}'),
  ('seedance-2-0', 'Seedance 2.0', 'Proven multimodal video with native audio.', 'bytedance:seedance@2.0', 210, 73930, '{"resolution_multipliers": {"720p": 2.15, "1080p": 5.5, "4K": 11.13}}'),
  ('kling-4-0-flash', 'Kling 4.0 Flash', 'Fast 720p motion for quick iteration.', 'klingai:kling-video@4.0-flash', 220, 94000, '{}'),
  ('wan-3-0-prime', 'Wan 3.0 Prime', 'Reference-led video with sound and multi-shot control.', 'alibaba:wan@3.0-prime', 230, 68000, '{"resolution_multipliers": {"720p": 2.06, "1080p": 4.12}}'),
  ('vidu-q3', 'Vidu Q3', 'Character-consistent video with start and end frames.', 'vidu:4@1', 240, 29250, '{"resolution_multipliers": {"720p": 2.22, "1080p": 2.67}}'),
  ('pixverse-v6', 'PixVerse V6', 'Stylised motion with audio at low cost.', 'pixverse:1@8', 250, 22000, '{"resolution_multipliers": {"540p": 1.41, "720p": 1.82, "1080p": 3.64}}'),
  ('runway-gen-4-5', 'Runway Gen-4.5', 'Runway film-grade motion and camera control.', 'runway:1@2', 440, 200000, '{"resolution_multipliers": {"1080p": 1.5}}'),
  ('veo-3-1-fast', 'Veo 3.1 Fast', 'Quick, polished video with native audio.', 'google:3@3', 20, 150000, '{"resolution_multipliers": {"4K": 2}, "audio_multiplier": 2}'),
  ('kling-3-0-pro', 'Kling 3.0 Pro', 'High-fidelity 1080p video with optional audio.', 'klingai:kling-video@3-pro', 30, 235500, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3.5}}'),
  ('minimax-hailuo-2-3', 'Hailuo 2.3', 'Expressive character motion with strong physics.', 'minimax:4@1', 350, 120000, '{"resolution_multipliers": {"1080p": 1.5}}'),
  ('wan-2-7', 'Wan 2.7', 'High-fidelity motion with audio and references.', 'alibaba:wan@2.7', 380, 90000, '{"resolution_multipliers": {"720p": 2, "1080p": 4}}'),
  ('seedance-2-5-flash', 'Seedance 2.5 Flash', 'Seedance detail at faster turnaround.', 'bytedance:seedance@2.5-flash', 410, 110000, '{"resolution_multipliers": {"720p": 2.25, "1080p": 5.92}}'),
  ('luma-ray-3-2', 'Ray3.2', 'Luma motion with strong world consistency.', 'luma:ray@3.2', 450, 150000, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3}}'),
  ('ltx-2-5-pro', 'LTX 2.5 Pro', 'High-fidelity LTX with audio and extension.', 'lightricks:ltx@2.5-pro', 490, 180000, '{"resolution_multipliers": {"1080p": 1.44, "2K": 2.11, "4K": 3.33}}'),
  ('kling-video-o1-pro', 'Kling O1 Pro', 'Reasoning-led edits and multi-shot control.', 'klingai:kling@o1', 320, 260000, '{"resolution_multipliers": {"1080p": 1.5, "4k": 3.5}}'),
  ('pixverse-v6-max', 'PixVerse V6 Max', 'Stylised motion with audio at higher fidelity.', 'pixverse:pixverse@6-max', 470, 40000, '{"resolution_multipliers": {"720p": 1.82, "1080p": 3.64}}');

insert into public.generation_models (slug, name, summary, provider, provider_model_key, sort_order, active)
select slug, name, summary, 'runware', provider_model_key, sort_order, false
from popular_catalog
on conflict (provider, provider_model_key) do update set
  slug = excluded.slug,
  name = excluded.name,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, popular.unit_price_micros, popular.pricing_rules::jsonb
from popular_catalog as popular
join public.generation_models as models
  on models.provider = 'runware' and models.provider_model_key = popular.provider_model_key
on conflict (model_id) do update set
  unit_price_micros = excluded.unit_price_micros,
  pricing_rules = excluded.pricing_rules,
  active = true,
  updated_at = now();

-- These rows can be re-inserted without capabilities by the placeholder
-- migrations above; fill them from the published Runware schema when empty.
update public.generation_models
set supported_modes = array['video'],
    supported_inputs = array['image'],
    supported_tasks = array['text_to_video', 'image_to_video'],
    input_slots = '[{"role": "first_frame", "kind": "image", "min": 1, "max": 1}]'::jsonb,
    resolutions = array['360p', '540p', '720p', '1080p'],
    durations_seconds = array[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    aspect_ratios = array['21:9', '16:9', '3:2', '4:3', '1:1', '3:4', '2:3', '9:16'],
    supports_audio = true,
    provider_cost_micros = 124000,
    provider_cost_unit = 'per_second',
    vendor_id = 'pixverse',
    vendor_name = 'PixVerse',
    vendor_logo_url = 'https://assets.runware.ai/e728689d-1295-4501-9cdd-0fa919afcc06.png',
    updated_at = now()
where provider = 'runware'
  and provider_model_key = 'pixverse:pixverse@6-max'
  and cardinality(supported_modes) = 0;

update public.generation_models
set supported_modes = array['video'],
    supported_inputs = array['image', 'video'],
    supported_tasks = '{}',
    input_slots = '[]'::jsonb,
    resolutions = array['1080p'],
    durations_seconds = array[3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    aspect_ratios = array['16:9', '1:1', '9:16'],
    supports_audio = true,
    provider_cost_micros = 168000,
    provider_cost_unit = 'per_second',
    vendor_id = 'klingai',
    vendor_name = 'Kling AI',
    vendor_logo_url = 'https://assets.runware.ai/f15ad256-9875-47bc-a5bf-0f4d3c45875e.png',
    updated_at = now()
where provider = 'runware'
  and provider_model_key = 'klingai:kling-video@3-pro'
  and cardinality(supported_modes) = 0;

update public.generation_models
set supported_modes = array['image'],
    supported_inputs = array['image', 'video'],
    supported_tasks = '{}',
    input_slots = '[]'::jsonb,
    resolutions = array['0.5K', '1K', '2K', '4K'],
    durations_seconds = '{}',
    aspect_ratios = array['1:1', '3:2', '2:3', '4:3', '3:4', '4:5', '5:4', '9:16', '16:9', '21:9', '4:1', '1:4', '8:1', '1:8'],
    supports_audio = false,
    provider_cost_micros = 152950,
    provider_cost_unit = 'per_image',
    vendor_id = 'google',
    vendor_name = 'Google',
    vendor_logo_url = 'https://assets.runware.ai/c6494cd0-df37-490c-a3b5-eedadec1d81e.png',
    updated_at = now()
where provider = 'runware'
  and provider_model_key = 'google:4@3'
  and cardinality(supported_modes) = 0;

update public.generation_models as models
set active = exists (
    select 1
    from popular_catalog as popular
    where popular.provider_model_key = models.provider_model_key
  ),
  updated_at = now()
where models.provider = 'runware';
