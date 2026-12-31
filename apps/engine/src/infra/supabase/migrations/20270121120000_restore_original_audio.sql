-- Restore original sound without changing asset IDs or grid previews.
update public.media_assets as media
set storage_key = restored.new_key, size_bytes = restored.bytes
from (values
  ('71c6340a-36e9-5535-ae7f-be911c83863e'::uuid, 'site/videos/antler-light/preview.mp4', 'site/videos/antler-light/original-audio/preview.mp4', 6331794),
  ('c468091a-ee06-57fe-8945-85483d377b38'::uuid, 'site/videos/apple-chase/preview.mp4', 'site/videos/apple-chase/original-audio/preview.mp4', 78271534),
  ('2f9ecaf4-11d5-5baf-aa3d-f929cc6bafd8'::uuid, 'site/videos/arctic-simulation/preview.mp4', 'site/videos/arctic-simulation/original-audio/preview.mp4', 25571409),
  ('0b5cead5-b18f-5441-8bb0-f6c5a7b2cc92'::uuid, 'site/videos/broadside-spray/preview.mp4', 'site/videos/broadside-spray/original-audio/preview.mp4', 12811221),
  ('eecafffa-2f84-5ea5-a250-8f7d6ce72201'::uuid, 'site/videos/carrier-deep/preview.mp4', 'site/videos/carrier-deep/original-audio/preview.mp4', 33813373),
  ('fb56d761-ccca-5dd7-8aec-b62258e1eea9'::uuid, 'site/videos/desert-light/preview.mp4', 'site/videos/desert-light/original-audio/preview.mp4', 24257166),
  ('b246c98a-e6d9-5564-9386-b82c22b947cb'::uuid, 'site/videos/desert-strider/preview.mp4', 'site/videos/desert-strider/original-audio/preview.mp4', 26678598),
  ('2621c457-2e80-5599-97f0-3baa6fc9c360'::uuid, 'site/videos/ember-cavalry/preview.mp4', 'site/videos/ember-cavalry/original-audio/preview.mp4', 51677003),
  ('32d5c862-26ef-5d69-9a75-8fa05431a7ef'::uuid, 'site/videos/forest-encounter/preview.mp4', 'site/videos/forest-encounter/original-audio/preview.mp4', 17104287),
  ('de039c7e-887d-5f9d-a640-3c58cd3f1c94'::uuid, 'site/videos/garden-companion/preview.mp4', 'site/videos/garden-companion/original-audio/preview.mp4', 7937955),
  ('885f4e3b-32c2-5472-9e16-66de128c3c5c'::uuid, 'site/videos/golden-herd/preview.mp4', 'site/videos/golden-herd/original-audio/preview.mp4', 35062230),
  ('80a5ea31-865f-5327-8cfd-0763a5b6cd57'::uuid, 'site/videos/inside-the-pulse/preview.mp4', 'site/videos/inside-the-pulse/original-audio/preview.mp4', 28653703),
  ('e65ce5ce-f7ea-522d-b8cf-5904f972a288'::uuid, 'site/videos/kitchen-fire/preview.mp4', 'site/videos/kitchen-fire/original-audio/preview.mp4', 14218104),
  ('db9022fa-2393-5858-84ac-d1b4a3012942'::uuid, 'site/videos/lunar-landing/preview.mp4', 'site/videos/lunar-landing/original-audio/preview.mp4', 20458975),
  ('0007bc8b-f0d7-52b7-9755-0c10b5821ca3'::uuid, 'site/videos/neon-pursuit/preview.mp4', 'site/videos/neon-pursuit/original-audio/preview.mp4', 23995793),
  ('ae90d3c9-eabe-5246-bf34-9dc97a0d2d2f'::uuid, 'site/videos/prism-frames/preview.mp4', 'site/videos/prism-frames/original-audio/preview.mp4', 19535431),
  ('68181c52-ab61-5a75-9b34-a81dfcf520a2'::uuid, 'site/videos/reef-descent/preview.mp4', 'site/videos/reef-descent/original-audio/preview.mp4', 44401271),
  ('72c7a97d-9d2e-58f5-a8a9-b3959ff09f5e'::uuid, 'site/videos/ribbon-courtyard/preview.mp4', 'site/videos/ribbon-courtyard/original-audio/preview.mp4', 6599087),
  ('7398363e-794d-56ca-b2f7-3e0862a54c78'::uuid, 'site/videos/summit-selfie/preview.mp4', 'site/videos/summit-selfie/original-audio/preview.mp4', 25304845)
) as restored(id, old_key, new_key, bytes)
where media.id = restored.id and media.storage_key = restored.old_key and media.owner_user_id is null;
