-- Rebrand catalog entries created before the aquile rename. Fresh databases
-- match no rows; existing databases are renamed in place.
update public.generation_models
set
  slug = replace(slug, 'chronolab', 'aquile'),
  name = replace(name, 'Chronolab', 'Aquile'),
  provider = replace(provider, 'chronolab', 'aquile')
where slug like '%chronolab%'
   or name like '%Chronolab%'
   or provider like '%chronolab%';
