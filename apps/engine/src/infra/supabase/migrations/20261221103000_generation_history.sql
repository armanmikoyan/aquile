-- Keep first-page reads bounded even for accounts with years of completed jobs.
create index if not exists generations_completed_mode_idx
  on public.generations (user_id, (settings->>'mode'), created_at desc, id desc)
  where status = 'succeeded' and output_asset_id is not null;

create index if not exists generations_active_user_idx
  on public.generations (user_id, (settings->>'mode'))
  where status in ('queued', 'running') and run_after is not null;
