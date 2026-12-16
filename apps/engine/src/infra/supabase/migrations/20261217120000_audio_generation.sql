-- Adds Runware audio models and accepts the audio formats their outputs use.
-- Capabilities, availability, vendor and synced costs still come from
-- `npm run catalog:sync`; these rows start inactive until the first sync.
insert into public.generation_models (slug, name, summary, provider, provider_model_key, sort_order, active)
values
  (
    'ace-step',
    'ACE-Step 1.5 Turbo',
    'Fast music and sound generation from a prompt.',
    'runware',
    'runware:ace-step@v1.5-turbo',
    260,
    false
  ),
  (
    'mirelo-sfx',
    'Mirelo SFX 1.1',
    'Sound effects and audio beds from a prompt or clip.',
    'runware',
    'mirelo:1@1',
    270,
    false
  )
on conflict (provider, provider_model_key) do nothing;

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, prices.unit_price_micros, prices.pricing_rules::jsonb
from (
  values
    ('ace-step', 75, '{}'),
    ('mirelo-sfx', 20000, '{}')
) as prices (slug, unit_price_micros, pricing_rules)
join public.generation_models as models on models.slug = prices.slug
on conflict (model_id) do nothing;

update storage.buckets
set allowed_mime_types = array[
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/mp4',
  'audio/ogg',
  'audio/flac'
]
where id = 'media';
