update public.site_entries
set data = jsonb_set(data, '{items}', coalesce((
  select jsonb_agg(item order by pos)
  from jsonb_array_elements(data->'items') with ordinality as entries(item, pos)
  where coalesce(item->>'id', '') not in ('summit-camp', 'night-drive-signal')
), '[]'::jsonb)), updated_at = now()
where key = 'explore';

delete from public.media_assets where owner_user_id is null and id in (
  '24aad42d-0c30-5e60-9b9d-c949dc956b04',
  '892de145-19a7-5892-bbd6-a62208e016e6',
  'a615ded7-3de7-5bdf-89bb-6ee07855e5b6',
  'dc55fea0-9d5b-5af1-b237-e7a8d34b95cf',
  '817775dc-8bc4-58bd-8eb5-e1cd2687f164',
  'bf48708c-6dad-516f-a21f-5ecaa455c4e9'
);
