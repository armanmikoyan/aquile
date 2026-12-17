-- Derive task and input-slot capabilities for active models that predate the
-- provider schema sync. Provider modes determine the task list; provider input
-- kinds determine the slots each task can read. Future catalog:sync runs keep
-- these rows authoritative from the provider schema.
update public.generation_models
set
  supported_tasks = array(
    select task.task
    from (
      values
        (1, 'text_to_video', 'video' = any(supported_modes)),
        (2, 'image_to_video', 'video' = any(supported_modes) and 'image' = any(supported_inputs)),
        (3, 'video_to_video', 'video' = any(supported_modes) and 'video' = any(supported_inputs)),
        (4, 'audio_to_video', 'video' = any(supported_modes) and 'audio' = any(supported_inputs)),
        (5, 'first_last_frame', 'video' = any(supported_modes) and 'image' = any(supported_inputs)),
        (6, 'reference_image', ('video' = any(supported_modes) or 'image' = any(supported_modes)) and 'image' = any(supported_inputs)),
        (7, 'motion_control', 'video' = any(supported_modes) and 'image' = any(supported_inputs) and 'video' = any(supported_inputs)),
        (8, 'text_to_image', 'image' = any(supported_modes)),
        (9, 'image_to_image', 'image' = any(supported_modes) and 'image' = any(supported_inputs)),
        (10, 'text_to_audio', 'audio' = any(supported_modes)),
        (11, 'audio_to_audio', 'audio' = any(supported_modes) and 'audio' = any(supported_inputs)),
        (12, 'image_to_audio', 'audio' = any(supported_modes) and 'image' = any(supported_inputs)),
        (13, 'video_to_audio', 'audio' = any(supported_modes) and 'video' = any(supported_inputs))
    ) as task(ord, task, included)
    where task.included
    order by task.ord
  ),
  input_slots = coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'role', slot.role,
          'kind', slot.kind,
          'min', slot.min_count,
          'max', slot.max_count
        )
        order by slot.ord
      )
      from (
        values
          (
            1,
            'first_frame',
            'image',
            1,
            1,
            'video' = any(supported_modes) and 'image' = any(supported_inputs)
          ),
          (
            2,
            'last_frame',
            'image',
            0,
            1,
            'video' = any(supported_modes) and 'image' = any(supported_inputs)
          ),
          (
            3,
            'reference_image',
            'image',
            1,
            9,
            'image' = any(supported_inputs)
          ),
          (
            4,
            'source_video',
            'video',
            1,
            1,
            ('video' = any(supported_modes) or 'audio' = any(supported_modes)) and 'video' = any(supported_inputs)
          ),
          (
            5,
            'reference_video',
            'video',
            1,
            5,
            ('video' = any(supported_modes) or 'image' = any(supported_modes)) and 'video' = any(supported_inputs)
          ),
          (
            6,
            'reference_audio',
            'audio',
            1,
            1,
            ('video' = any(supported_modes) or 'audio' = any(supported_modes)) and 'audio' = any(supported_inputs)
          )
      ) as slot(ord, role, kind, min_count, max_count, included)
      where slot.included
    ),
    '[]'::jsonb
  ),
  updated_at = now()
where active = true
  and cardinality(supported_tasks) = 0;
