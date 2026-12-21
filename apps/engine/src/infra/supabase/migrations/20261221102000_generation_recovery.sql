-- A queued row waits for its hold. A terminal row waits for settlement and
-- delivery of its notification. Neither needs a second inference attempt.
alter table public.generations
  add column reconcile_after timestamptz,
  add column provider_submitted boolean not null default false;

-- Repair old interrupted jobs without replaying every completed generation.
update public.generations g
set reconcile_after = now()
where (g.status = 'queued' and g.run_after is null)
   or (g.status in ('succeeded', 'failed') and (
      (exists (select 1 from public.transactions where idempotency_key = 'reserve:' || g.id::text)
       and not exists (select 1 from public.transactions where idempotency_key = 'settle:' || g.id::text))
      or not exists (select 1 from public.notifications where generation_id = g.id)
   ));

create index generations_reconcile_idx on public.generations (reconcile_after)
  where reconcile_after is not null;

-- Billing writes this fence under the same user lock as reserve. A delayed
-- request cannot create a new hold between the unpaid check and job deletion.
-- After deletion the existing ledger FK prevents a late reservation.
create table public.cancelled_reservations (
  generation_id uuid primary key references public.generations (id) on delete cascade
);
alter table public.cancelled_reservations enable row level security;
