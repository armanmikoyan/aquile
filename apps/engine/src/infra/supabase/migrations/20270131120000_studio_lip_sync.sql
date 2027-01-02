insert into public.generation_models (slug, name, summary, provider, provider_model_key, sort_order, active, provider_available) values
('sync-lipsync-2', 'Sync Lipsync 2', 'Synchronize a video with speech.', 'runware', 'sync:lipsync-2@1', 145, true, true),
('kling-lip-sync', 'Kling Lip Sync', 'Synchronize a video with speech.', 'runware', 'klingai:7@1', 146, true, true)
on conflict (provider, provider_model_key) do nothing;
