update public.site_entries
set data = jsonb_set(data, '{items}', coalesce((
  select jsonb_agg(item order by pos)
  from jsonb_array_elements(data->'items') with ordinality as entries(item, pos)
  where item->>'assetId' is distinct from 'ce94b3a2-1641-5983-99db-29942222e737'
), '[]'::jsonb)), updated_at = now()
where key = 'explore';

delete from public.media_assets
where owner_user_id is null and id in (
  'ce94b3a2-1641-5983-99db-29942222e737',
  'ec1e2398-3e24-535a-a585-b20d0e3007e4',
  '046861cf-7c53-59aa-9939-19bacc23af5f'
);
