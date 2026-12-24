-- Adds the latest popular Runware models: Seedance 2.6, Muse Video 2,
-- HappyWan Prime, Kling 4.5 Preview and HappyHorse 1.1. Names, summaries,
-- sort order and selling prices are ours; capabilities, upstream cost, vendor
-- and provider availability come from `npm run catalog:sync`.
create temporary table latest_catalog (
  slug text not null,
  name text not null,
  summary text not null,
  provider_model_key text not null,
  sort_order int not null,
  unit_price_micros bigint not null,
  pricing_rules text not null
) on commit drop;

insert into latest_catalog (slug, name, summary, provider_model_key, sort_order, unit_price_micros, pricing_rules)
values
  ('seedance-2-6', 'Seedance 2.6', 'ByteDance''s latest video with native audio, references and 4K.', 'bytedance:seedance@2.6', 5, 380000, '{"resolution_multipliers": {"1080p": 2.5, "4k": 4.16}}'),
  ('kling-4-5-preview', 'Kling 4.5 Preview', 'Early access to Kling''s next generation of cinematic motion.', 'klingai:kling-video@4.5-preview', 15, 85000, '{"resolution_multipliers": {"1080p": 3.65}}'),
  ('muse-video-2', 'Muse Video 2', 'Meta video with long 30-second takes and reference control.', 'meta:muse@video-2', 25, 110000, '{}'),
  ('happywan-prime', 'HappyWan Prime', 'Alibaba''s flagship video with expressive motion up to 4K.', 'alibaba:happywan@prime', 55, 85000, '{"resolution_multipliers": {"720p": 2.06, "1080p": 4.12, "4k": 8.7}}'),
  ('happyhorse-1-1', 'HappyHorse 1.1', 'Alibaba video for expressive characters and fast motion.', 'alibaba:happyhorse@1.1', 235, 180000, '{"resolution_multipliers": {"1080p": 1.3}}'),
  ('seedance-2-6-flash', 'Seedance 2.6 Flash', 'Fast Seedance 2.6 video at lower cost.', 'bytedance:seedance@2.6-flash', 405, 155000, '{"resolution_multipliers": {"1080p": 2}}');

insert into public.generation_models (slug, name, summary, provider, provider_model_key, sort_order, active)
select slug, name, summary, 'runware', provider_model_key, sort_order, true
from latest_catalog
on conflict (provider, provider_model_key) do update set
  slug = excluded.slug,
  name = excluded.name,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  active = true,
  updated_at = now();

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, latest.unit_price_micros, latest.pricing_rules::jsonb
from latest_catalog as latest
join public.generation_models as models
  on models.provider = 'runware' and models.provider_model_key = latest.provider_model_key
on conflict (model_id) do update set
  unit_price_micros = excluded.unit_price_micros,
  pricing_rules = excluded.pricing_rules,
  active = true,
  updated_at = now();
