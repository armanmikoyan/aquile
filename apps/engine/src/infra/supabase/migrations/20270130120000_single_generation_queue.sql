-- Deployment already determines the pg-boss schema. Refuse the switch if
-- outstanding work would be stranded without a corresponding queue message.
do $$
begin
  if exists (
    select 1 from public.generations
    where status in ('queued', 'running')
      and queue_environment is distinct from deployment
  ) then
    raise exception 'Drain outstanding generations with the previous worker before upgrading';
  end if;
end;
$$;

alter table public.generations drop column queue_environment;
