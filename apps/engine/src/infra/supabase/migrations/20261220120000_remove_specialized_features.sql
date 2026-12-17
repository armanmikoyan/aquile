update public.generation_models
set
  supported_tasks = array(
    select kept.task
    from unnest(coalesce(supported_tasks, '{}'::text[])) as kept(task)
    where kept.task = any (
      array[
        'text_to_video',
        'image_to_video',
        'first_last_frame',
        'video_to_video',
        'reference_image',
        'text_to_image',
        'image_to_image',
        'text_to_audio',
        'text_to_speech',
        'text_to_music'
      ]::text[]
    )
  ),
  input_slots = coalesce(
    (
      select jsonb_agg(item.slot order by item.ord)
      from jsonb_array_elements(coalesce(input_slots, '[]'::jsonb)) with ordinality as item(slot, ord)
      where item.slot->>'role' = any (
        array['first_frame', 'last_frame', 'reference_image', 'source_video']::text[]
      )
    ),
    '[]'::jsonb
  ),
  updated_at = now();

update public.generation_models
set active = false, updated_at = now()
where active = true
  and (
    (
      provider = 'runware'
      and provider_model_key in ('runware:504@1', 'ideogram:remove-background@0', 'picsart:1@1')
    )
    or cardinality(coalesce(supported_tasks, '{}'::text[])) = 0
  );
