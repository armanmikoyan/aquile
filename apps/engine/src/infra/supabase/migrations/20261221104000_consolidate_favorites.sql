-- Backfill legacy likes before retiring the old column in a later deployment.
insert into public.favorite_assets (user_id, asset_id, created_at)
select owner_user_id, id, created_at from public.media_assets
where favorite and completed_at is not null and owner_user_id is not null
on conflict (user_id, asset_id) do nothing;
