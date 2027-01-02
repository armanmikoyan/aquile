-- Refuse to discard a saved favorite if the existing backfill is incomplete.
do $$
begin
  if exists (
    select 1 from public.media_assets m
    where m.favorite and m.completed_at is not null and m.owner_user_id is not null
      and not exists (
        select 1 from public.favorite_assets f where f.asset_id = m.id and f.user_id = m.owner_user_id
      )
  ) then
    raise exception 'Review unmatched favorite flags before retiring media_assets.favorite';
  end if;
end;
$$;

alter table public.media_assets drop column favorite;
drop table public.maintenance_schedule;
