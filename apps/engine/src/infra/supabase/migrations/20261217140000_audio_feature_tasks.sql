-- Expose speech, music and voice-change features for the audio studio and its
-- navigation menu while keeping the provider's underlying task tags intact.
update public.generation_models
set
  supported_tasks = array_append(supported_tasks, 'text_to_speech'),
  updated_at = now()
where provider = 'runware'
  and provider_model_key in (
    'bytedance:seed-audio@1.0',
    'minimax:speech@2.8',
    'alibaba:qwen@3-tts-1.7b-customvoice',
    'inworld:tts@2',
    'fishaudio:s2.1@pro',
    'heygen:voice@1.0',
    'google:gemini@3.8-flash-tts'
  )
  and not ('text_to_speech' = any(supported_tasks));

update public.generation_models
set
  supported_tasks = array_append(supported_tasks, 'text_to_music'),
  updated_at = now()
where provider = 'runware'
  and provider_model_key in (
    'minimax:music@2.6',
    'google:lyria@3-pro',
    'runware:ace-step@v1.5-turbo'
  )
  and not ('text_to_music' = any(supported_tasks));

update public.generation_models
set
  supported_tasks = array_append(supported_tasks, 'voice_change'),
  updated_at = now()
where provider = 'runware'
  and provider_model_key in (
    'bytedance:seed-audio@1.0',
    'heygen:voice@1.0'
  )
  and not ('voice_change' = any(supported_tasks));
