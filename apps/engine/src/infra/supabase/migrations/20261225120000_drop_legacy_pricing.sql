-- Selling prices live in the pinned rate card and provider costs are not stored.
drop table if exists public.model_prices;

alter table public.generation_models
  drop column if exists provider_cost_micros,
  drop column if exists provider_cost_unit;
