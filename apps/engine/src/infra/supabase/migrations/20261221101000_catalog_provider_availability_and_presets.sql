-- active is now operator-owned. A sync may only change provider_available.
alter table public.generation_models
  add column provider_available boolean not null default false,
  add column size_presets jsonb not null default '[]'::jsonb
    check (jsonb_typeof(size_presets) = 'array');

-- Runware's old independent resolution/ratio lists cannot reconstruct pixels
-- or valid pairs. Keep those rows offline until the next schema sync.
update public.generation_models
set provider_available = active
where provider <> 'runware';

-- The remove_specialized_features migration also switched off empty seeds.
-- Only restore first-sync eligibility for the curated popular catalog, never
-- a disabled model with known capabilities or an intentionally retired seed.
update public.generation_models
set active = true
where provider = 'runware'
  and not active
  and cardinality(supported_modes) = 0
  and cardinality(supported_tasks) = 0
  and provider_model_key in (
    'google:gemini-nano-banana@3', 'bytedance:seedream@5.5', 'openai:gpt-image@2.6-sunburst',
    'bfl:flux@3.1-image', 'ideogram:4.6@0', 'klingai:kling-image@4.0', 'google:nano-banana@2.1',
    'bytedance:seedream@5.0-pro', 'bfl:5@1', 'recraft:v4.1@0', 'alibaba:qwen-image@3.0',
    'xai:grok-imagine@image-2.0', 'google:4@2', 'google:4@3', 'bfl:7@1', 'bfl:flux@3-image',
    'ideogram:4.5@0', 'bytedance:seedream@5.0-flash', 'openai:gpt-image@2.6-flare',
    'krea:krea@3', 'alibaba:qwen-image@3.0-pro', 'klingai:kling-image@o3',
    'bytedance:seedance@2.5', 'klingai:kling-video@4.0', 'alibaba:wan@3.0', 'google:3@2',
    'minimax:h3@0', 'alibaba:happywan@0', 'xai:grok-imagine@video-1.5', 'lightricks:ltx@2.5-fast',
    'bytedance:seedance@2.0', 'klingai:kling-video@4.0-flash', 'alibaba:wan@3.0-prime',
    'vidu:4@1', 'pixverse:1@8', 'runway:1@2', 'google:3@3', 'klingai:kling-video@3-pro',
    'minimax:4@1', 'alibaba:wan@2.7', 'bytedance:seedance@2.5-flash', 'luma:ray@3.2',
    'lightricks:ltx@2.5-pro', 'klingai:kling@o1', 'pixverse:pixverse@6-max'
  );

-- An old sync may already have re-enabled the three removed utilities.
update public.generation_models
set active = false
where provider = 'runware'
  and provider_model_key in ('runware:504@1', 'ideogram:remove-background@0', 'picsart:1@1');
