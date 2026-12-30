update public.site_entries
set data = jsonb_set(data, '{items}', (
  select coalesce(jsonb_agg(item order by pos), '[]'::jsonb)
  from jsonb_array_elements(data->'items') with ordinality as entries(item,pos)
  where coalesce(item->>'assetId','') not in (
    'd98c4ce7-de5f-5340-a098-470b9b6b71ba',
    'dc92fc44-d735-57b5-9bf6-b6d2a49823dd',
    '42bd27fb-9d74-554f-884c-9e4df6635271'
  )
)), updated_at = now()
where key = 'explore';
