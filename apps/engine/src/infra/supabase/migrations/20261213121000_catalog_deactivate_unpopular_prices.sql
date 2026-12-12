-- The scheduled catalog sync refreshes upstream availability and can re-enable
-- legacy models. Keep prices active only for the curated catalog so those
-- models cannot return to offerings.
update public.model_prices as prices
set active = false,
    updated_at = now()
from public.generation_models as models
where prices.model_id = models.id
  and prices.active
  and not models.active;
