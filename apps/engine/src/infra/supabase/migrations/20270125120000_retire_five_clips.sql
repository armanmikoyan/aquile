with reef as (
  select item from public.site_entries, jsonb_array_elements(data->'items') item
  where key = 'explore' and item->>'id' = 'reef-dive'
  limit 1
)
update public.site_entries
set data = jsonb_set(data, '{videoItems}', (
  select jsonb_agg(case when item->>'id' = 'paper-fox' then reef.item else item end order by pos)
  from jsonb_array_elements(data->'videoItems') with ordinality as entries(item, pos)
)), updated_at = now()
from reef where key = 'home';

update public.site_entries
set data = jsonb_set(data, '{items}', coalesce((
  select jsonb_agg(item order by pos)
  from jsonb_array_elements(data->'items') with ordinality as entries(item, pos)
  where coalesce(item->>'id', '') not in ('paper-fox', 'golden-herd', 'evening-meadow', 'emerald-escape', 'luminous-path')
), '[]'::jsonb)), updated_at = now()
where key = 'explore';

delete from public.media_assets where owner_user_id is null and id in (
  '885f4e3b-32c2-5472-9e16-66de128c3c5c',
  'e062ec30-99d0-538f-8731-018cc35d5360',
  '6e168ef9-7c51-5172-bf04-2c1d6dc11197',
  '9162e8ea-29ba-548d-abc9-3411b690c5cb',
  '4a5ed63d-29f9-5eea-b51d-5d4ee3d105b1',
  '52ab2b1e-9e9e-5c82-8c1a-b1077fa3d108',
  '7cd0dffa-973b-585b-8237-49651681b40c',
  'c1fa3443-6829-50db-b762-2422f5fd142a',
  '2e545c55-dd25-5176-90cf-cd742476772a',
  '3dfeb569-1e1b-5af2-bbf7-a20b71e407ea',
  'faf310ae-4c6c-5eaf-8d6f-4ec5206935d2',
  '39cbf46a-dc1b-5d09-8c34-1c719d7ecdd8',
  'a5092449-99ee-58cc-b986-b0c1b708a343',
  'a5104159-f76f-56c4-9c22-badcfed1c25a',
  '67073c2e-cf6c-5237-873a-af8f68cad18c',
  '0efd8115-0c7d-579f-98df-7d1122a2944a',
  '9f21f32a-8ef3-4391-8da7-0c19fdada83d'
);
