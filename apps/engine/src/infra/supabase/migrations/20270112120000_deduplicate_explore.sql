-- Retain the first listing for each video and preserve every image in order.
update public.site_entries
set data = jsonb_set(data, '{items}', (
  select coalesce(jsonb_agg(item order by pos), '[]'::jsonb)
  from (
    select item, pos, row_number() over (
      partition by item->>'kind', item->>'assetId' order by pos
    ) as occurrence
    from jsonb_array_elements(data->'items') with ordinality as entries(item,pos)
    where coalesce(item->>'id','') not in (
      'frontier-motion-01',
      'frontier-motion-02',
      'frontier-motion-04',
      'frontier-motion-09',
      'frontier-motion-10',
      'frontier-motion-12',
      'frontier-motion-21',
      'frontier-motion-22',
      'frontier-motion-26',
      'frontier-motion-30'
    )
  ) ranked
  where item->>'kind' is distinct from 'video' or item->>'assetId' is null or occurrence = 1
)), updated_at = now()
where key = 'explore';
