-- Real image utility workflows and inpaint support on the image models that
-- expose a mask input. Utility prices are fixed per image and are attached
-- separately because their schemas carry no billable rate table.
insert into public.generation_models (
  slug,
  name,
  summary,
  provider,
  provider_model_key,
  vendor_id,
  vendor_name,
  vendor_logo_url,
  supported_modes,
  supported_inputs,
  supported_tasks,
  input_slots,
  resolutions,
  durations_seconds,
  aspect_ratios,
  supports_audio,
  provider_cost_micros,
  provider_cost_unit,
  sort_order,
  active
)
values
  (
    'real-esrgan',
    'Real-ESRGAN',
    'Fast 2x and 4x upscaling that sharpens detail.',
    'runware',
    'runware:504@1',
    null,
    null,
    null,
    array['image'],
    array['image'],
    array['upscale'],
    '[{"role": "source_image", "kind": "image", "min": 1, "max": 1}]'::jsonb,
    array['2x', '4x'],
    '{}'::int[],
    array['Original'],
    false,
    1300,
    'per_image',
    700,
    true
  ),
  (
    'ideogram-remove-background',
    'Ideogram Remove Background',
    'Clean cutouts with transparent backgrounds.',
    'runware',
    'ideogram:remove-background@0',
    'ideogram',
    'Ideogram',
    'https://assets.runware.ai/74d83fcd-ee79-4c06-b923-a7300ca35c17.png',
    array['image'],
    array['image'],
    array['remove_background'],
    '[{"role": "source_image", "kind": "image", "min": 1, "max": 1}]'::jsonb,
    array['Original'],
    '{}'::int[],
    array['Original'],
    false,
    10000,
    'per_image',
    710,
    true
  ),
  (
    'picsart-image-vectorizer',
    'Picsart Image Vectorizer',
    'Turn a raster image into scalable SVG vectors.',
    'runware',
    'picsart:1@1',
    'picsart',
    'Picsart',
    'https://assets.runware.ai/3bfcc9a2-3fd4-4974-ba1d-055e00b156c1.png',
    array['image'],
    array['image'],
    array['vectorize'],
    '[{"role": "source_image", "kind": "image", "min": 1, "max": 1}]'::jsonb,
    array['Original'],
    '{}'::int[],
    array['Original'],
    false,
    40000,
    'per_image',
    720,
    true
  )
on conflict (provider, provider_model_key) do update set
  slug = excluded.slug,
  name = excluded.name,
  summary = excluded.summary,
  vendor_id = excluded.vendor_id,
  vendor_name = excluded.vendor_name,
  vendor_logo_url = excluded.vendor_logo_url,
  supported_modes = excluded.supported_modes,
  supported_inputs = excluded.supported_inputs,
  supported_tasks = excluded.supported_tasks,
  input_slots = excluded.input_slots,
  resolutions = excluded.resolutions,
  durations_seconds = excluded.durations_seconds,
  aspect_ratios = excluded.aspect_ratios,
  supports_audio = excluded.supports_audio,
  provider_cost_micros = excluded.provider_cost_micros,
  provider_cost_unit = excluded.provider_cost_unit,
  sort_order = excluded.sort_order,
  active = true,
  updated_at = now();

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, prices.unit_price_micros, '{}'::jsonb
from (
  values
    ('runware:504@1', 3000),
    ('ideogram:remove-background@0', 15000),
    ('picsart:1@1', 50000)
) as prices (provider_model_key, unit_price_micros)
join public.generation_models as models
  on models.provider = 'runware' and models.provider_model_key = prices.provider_model_key
on conflict (model_id) do update set
  unit_price_micros = excluded.unit_price_micros,
  pricing_rules = excluded.pricing_rules,
  active = true,
  updated_at = now();

-- Keep the text and edit workflows while adding inpaint plus the real mask
-- and reference slots those models publish in their request schemas.
update public.generation_models
set
  supported_modes = array['image'],
  supported_inputs = array['image', 'video'],
  supported_tasks = array['text_to_image', 'image_to_image', 'reference_image', 'inpaint'],
  input_slots = '[
    {"role": "reference_image", "kind": "image", "min": 1, "max": 14},
    {"role": "mask_image", "kind": "image", "min": 1, "max": 1},
    {"role": "reference_video", "kind": "video", "min": 1, "max": 10}
  ]'::jsonb,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'google:gemini-nano-banana@3';

update public.generation_models
set
  supported_modes = array['image'],
  supported_inputs = array['image'],
  supported_tasks = array['text_to_image', 'image_to_image', 'reference_image', 'inpaint'],
  input_slots = '[
    {"role": "reference_image", "kind": "image", "min": 1, "max": 16},
    {"role": "mask_image", "kind": "image", "min": 1, "max": 1}
  ]'::jsonb,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'openai:gpt-image@2.6-sunburst';
