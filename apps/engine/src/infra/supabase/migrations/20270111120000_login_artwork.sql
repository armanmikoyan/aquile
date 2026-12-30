with artwork as (
  select jsonb_object_agg(item ->> 'id', item) as images
  from public.site_entries, lateral jsonb_array_elements(data -> 'items') as media(item)
  where key = 'explore' and item ->> 'id' in ('ashen-court', 'wolf-oath', 'moth-regent', 'ember-falcon')
)
update public.site_entries
set data = data || jsonb_build_object(
  'hero', images -> 'ashen-court',
  'thumbnails', jsonb_build_array(images -> 'wolf-oath', images -> 'moth-regent', images -> 'ember-falcon')
), updated_at = now()
from artwork
where key = 'login' and images ?& array['ashen-court', 'wolf-oath', 'moth-regent', 'ember-falcon'];
