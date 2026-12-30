update public.site_entries as h
set data = jsonb_set(h.data, '{videoItems,9}', portrait.item), updated_at = now()
from public.site_entries as e
cross join lateral jsonb_array_elements(e.data->'items') as portrait(item)
where h.key = 'home' and e.key = 'explore'
  and h.data #>> '{videoItems,9,id}' = 'gold-circuit'
  and portrait.item->>'id' = 'studio-portrait';
