-- Complete the audio catalog shown in the studio and mega menu, keeping the
-- audio workflows limited to text-to-audio and audio-to-audio.
insert into public.generation_models (
  slug,
  name,
  summary,
  provider,
  provider_model_key,
  vendor_id,
  vendor_name,
  vendor_logo_url,
  supported_modes,
  supported_inputs,
  supported_tasks,
  input_slots,
  resolutions,
  durations_seconds,
  aspect_ratios,
  supports_audio,
  provider_cost_micros,
  provider_cost_unit,
  sort_order,
  active
)
select
  v.slug,
  v.name,
  v.summary,
  'runware',
  v.provider_model_key,
  v.vendor_id,
  v.vendor_name,
  (
    select existing.vendor_logo_url
    from public.generation_models as existing
    where existing.vendor_id = v.vendor_id
      and existing.vendor_logo_url is not null
    limit 1
  ),
  array['audio'],
  v.supported_inputs,
  v.supported_tasks,
  v.input_slots::jsonb,
  array['MP3', 'WAV', 'FLAC', 'OGG'],
  '{}'::int[],
  array['1:1'],
  false,
  v.provider_cost_micros,
  'per_second',
  v.sort_order,
  true
from (
  values
    (
      'seed-audio-1-0',
      'Seed Audio 1.0',
      'ByteDance audio with natural speech and effects.',
      'bytedance:seed-audio@1.0',
      'bytedance',
      'ByteDance',
      array['audio'],
      array['text_to_audio', 'audio_to_audio'],
      '[{"role": "reference_audio", "kind": "audio", "min": 1, "max": 3}]',
      2633,
      260
    ),
    (
      'minimax-speech-2-8',
      'MiniMax Speech 2.8 HD',
      'Expressive speech with voice cloning.',
      'minimax:speech@2.8',
      'minimax',
      'MiniMax',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      300,
      270
    ),
    (
      'minimax-music-2-6',
      'MiniMax Music 2.6',
      'Prompt-to-music with song structure control.',
      'minimax:music@2.6',
      'minimax',
      'MiniMax',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      2500,
      280
    ),
    (
      'lyria-3-pro',
      'Lyria 3 Pro',
      'Google music generation for score and ambience.',
      'google:lyria@3-pro',
      'google',
      'Google',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      1333,
      290
    ),
    (
      'qwen3-tts-1-7b-customvoice',
      'Qwen3-TTS 1.7B',
      'Multilingual speech with custom voices.',
      'alibaba:qwen@3-tts-1.7b-customvoice',
      'alibaba',
      'Alibaba',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      225,
      300
    ),
    (
      'inworld-tts-2',
      'Inworld TTS 2',
      'Low-latency speech with emotional range.',
      'inworld:tts@2',
      'inworld',
      'Inworld AI',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      525,
      310
    ),
    (
      'fish-audio-s2-1-pro',
      'Fish Audio S2.1 Pro',
      'Fast voice cloning and multilingual speech.',
      'fishaudio:s2.1@pro',
      'fish-audio',
      'Fish Audio',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      337,
      320
    ),
    (
      'heygen-voice-1-0',
      'HeyGen Voice 1.0',
      'Studio voiceovers matched to avatars.',
      'heygen:voice@1.0',
      'heygen',
      'HeyGen',
      array['audio'],
      array['text_to_audio', 'audio_to_audio'],
      '[{"role": "reference_audio", "kind": "audio", "min": 1, "max": 1}]',
      225,
      330
    ),
    (
      'gemini-3-8-flash-tts',
      'Gemini 3.8 Flash TTS',
      'Fast, natural speech from Google.',
      'google:gemini@3.8-flash-tts',
      'google',
      'Google',
      '{}'::text[],
      array['text_to_audio'],
      '[]',
      500,
      340
    )
) as v (
  slug,
  name,
  summary,
  provider_model_key,
  vendor_id,
  vendor_name,
  supported_inputs,
  supported_tasks,
  input_slots,
  provider_cost_micros,
  sort_order
)
on conflict (provider, provider_model_key) do update set
  name = excluded.name,
  summary = excluded.summary,
  vendor_id = excluded.vendor_id,
  vendor_name = excluded.vendor_name,
  vendor_logo_url = excluded.vendor_logo_url,
  supported_modes = excluded.supported_modes,
  supported_inputs = excluded.supported_inputs,
  supported_tasks = excluded.supported_tasks,
  input_slots = excluded.input_slots,
  resolutions = excluded.resolutions,
  durations_seconds = excluded.durations_seconds,
  aspect_ratios = excluded.aspect_ratios,
  supports_audio = excluded.supports_audio,
  provider_cost_micros = excluded.provider_cost_micros,
  provider_cost_unit = excluded.provider_cost_unit,
  sort_order = excluded.sort_order,
  active = true,
  updated_at = now();

-- Keep the existing audio models aligned with the same two workflows and order.
update public.generation_models
set
  supported_tasks = array['text_to_audio'],
  supported_inputs = '{}',
  input_slots = '[]'::jsonb,
  sort_order = 350,
  updated_at = now()
where provider = 'runware'
  and provider_model_key = 'mirelo:1@1';

update public.generation_models
set sort_order = 360, updated_at = now()
where provider = 'runware'
  and provider_model_key = 'runware:ace-step@v1.5-turbo';

insert into public.model_prices (model_id, unit_price_micros, pricing_rules)
select models.id, prices.unit_price_micros, prices.pricing_rules::jsonb
from (
  values
    ('bytedance:seed-audio@1.0', 5000, '{}'),
    ('minimax:speech@2.8', 1000, '{}'),
    ('minimax:music@2.6', 5000, '{}'),
    ('google:lyria@3-pro', 2500, '{}'),
    ('alibaba:qwen@3-tts-1.7b-customvoice', 1000, '{}'),
    ('inworld:tts@2', 1500, '{}'),
    ('fishaudio:s2.1@pro', 1500, '{}'),
    ('heygen:voice@1.0', 500, '{}'),
    ('google:gemini@3.8-flash-tts', 1500, '{}'),
    ('mirelo:1@1', 20000, '{}'),
    ('runware:ace-step@v1.5-turbo', 75, '{}')
) as prices (provider_model_key, unit_price_micros, pricing_rules)
join public.generation_models as models
  on models.provider = 'runware'
 and models.provider_model_key = prices.provider_model_key
on conflict (model_id) do update set
  unit_price_micros = excluded.unit_price_micros,
  pricing_rules = excluded.pricing_rules,
  active = true,
  updated_at = now();
