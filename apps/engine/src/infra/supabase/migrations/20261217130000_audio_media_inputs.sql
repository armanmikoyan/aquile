-- Align the audio catalog with the Runware model schemas so image-to-audio and
-- video-to-audio are offered alongside the existing audio workflows.
update public.generation_models
set
  supported_inputs = array['image', 'audio'],
  supported_tasks = array['text_to_audio', 'image_to_audio', 'audio_to_audio'],
  input_slots = '[{"role": "reference_image", "kind": "image", "min": 1, "max": 1}, {"role": "reference_audio", "kind": "audio", "min": 1, "max": 3}]'::jsonb,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'bytedance:seed-audio@1.0';

update public.generation_models
set
  supported_inputs = array['image'],
  supported_tasks = array['text_to_audio', 'image_to_audio'],
  input_slots = '[{"role": "reference_image", "kind": "image", "min": 1, "max": 10}]'::jsonb,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'google:lyria@3-pro';

update public.generation_models
set
  supported_inputs = array['video'],
  supported_tasks = array['text_to_audio', 'video_to_audio'],
  input_slots = '[{"role": "source_video", "kind": "video", "min": 1, "max": 1}]'::jsonb,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'mirelo:1@1';
