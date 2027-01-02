update public.site_entries as h
set data = jsonb_set(h.data, '{videoItems}', (
  select jsonb_agg(coalesce(replacement, original) order by pos)
  from jsonb_array_elements(h.data->'videoItems') with ordinality as clips(original, pos)
  left join jsonb_array_elements(e.data->'items') as candidates(replacement)
    on replacement->>'id' = case original->>'id'
      when 'storm-cavalry' then 'tower-clearance'
      when 'reef-dive' then 'station-escape'
      when 'polar-ignition' then 'carrier-deep'
      when 'petal-blade' then 'frontier-motion-28'
    end
)), updated_at = now()
from public.site_entries as e
where h.key = 'home' and e.key = 'explore';
