-- Attach prices to the audio models by provider key so rows created by an
-- earlier catalog sync (with different slugs) are offered too.
insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, prices.unit_price_micros, prices.pricing_rules::jsonb
from (
  values
    ('runware:ace-step@v1.5-turbo', 75, '{}'),
    ('mirelo:1@1', 20000, '{}')
) as prices (provider_model_key, unit_price_micros, pricing_rules)
join public.generation_models as models
  on models.provider = 'runware'
 and models.provider_model_key = prices.provider_model_key
on conflict (model_id) do update set
  unit_price_micros = excluded.unit_price_micros,
  pricing_rules = excluded.pricing_rules,
  active = true,
  updated_at = now();
