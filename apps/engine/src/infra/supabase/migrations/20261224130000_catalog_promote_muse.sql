-- Surfaces Muse Video 2 inside the nav mega menu's five visible model slots
-- while keeping the rest of the catalog order unchanged.
update public.generation_models
set sort_order = 12, updated_at = now()
where provider = 'runware' and provider_model_key = 'meta:muse@video-2';
