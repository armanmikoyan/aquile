-- Some databases recorded the dispatch migration before all of its
-- additions were present. Preserve existing rows and complete either schema.
-- Older rows belong to the live deployment. Only newly recorded checkouts
-- with known provenance are eligible for automatic payment recovery.
alter table public.generations add column if not exists deployment text not null default 'production'
  check (deployment in ('development', 'production'));
alter table public.payments
  add column if not exists paddle_environment text check (paddle_environment in ('sandbox', 'production')),
  add column if not exists check_after timestamptz;
create index if not exists payments_pending_check on public.payments (paddle_environment, check_after)
  where status = 'created';

create table if not exists public.worker_heartbeats (
  deployment text primary key,
  last_seen timestamptz not null
);
alter table public.worker_heartbeats enable row level security;

alter table public.generations add column if not exists provider_submitted_at timestamptz;

-- Preserve historical live balances. Development credits and charges must
-- never affect the amount that can be spent on a real provider.
alter table public.transactions add column if not exists deployment text not null default 'production'
  check (deployment in ('development', 'production'));
create index if not exists transactions_deployment_user on public.transactions
  (deployment, user_id, created_at desc, id desc);

-- Both dispatchers use the same transitions. Record them in the claim or
-- settlement transaction, without retaining prompts, signed URLs or payloads.
alter table public.generations add column if not exists last_retry_code text;
create table if not exists public.generation_attempts (
  generation_id uuid not null references public.generations(id) on delete cascade,
  attempt integer not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  resumed boolean not null,
  outcome text check (outcome in ('expired', 'retry', 'succeeded', 'failed')),
  error_code text,
  primary key (generation_id, attempt)
);
alter table public.generation_attempts enable row level security;

create or replace function public.record_generation_attempt() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'running' then
    update public.generation_attempts
       set finished_at = now(),
           outcome = case new.status
             when 'running' then 'expired'
             when 'queued' then 'retry'
             else new.status
           end,
           error_code = case when new.status = 'queued' then new.last_retry_code else new.failure_code end
     where generation_id = old.id and attempt = old.attempts;
  end if;

  if new.status = 'running' then
    insert into public.generation_attempts (generation_id, attempt, resumed)
    values (new.id, new.attempts, new.provider_submitted);
  end if;
  return new;
end;
$$;

create or replace trigger generation_attempt_history after update of status, attempts on public.generations
for each row when (old.status is distinct from new.status or old.attempts <> new.attempts)
execute function public.record_generation_attempt();
