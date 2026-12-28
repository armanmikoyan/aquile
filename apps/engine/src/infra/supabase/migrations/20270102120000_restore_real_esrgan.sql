-- Reactivate the existing utility binding without changing its installation-specific ID.
update public.generation_models
set active = true,
    provider_available = true,
    supported_tasks = array['upscale'],
    input_slots = '[{"role":"reference_image","kind":"image","min":1,"max":1}]'::jsonb,
    resolutions = array['2x', '4x'],
    aspect_ratios = array['Original'],
    size_presets = '[]'::jsonb,
    updated_at = now()
where provider = 'runware' and provider_model_key = 'runware:504@1';
