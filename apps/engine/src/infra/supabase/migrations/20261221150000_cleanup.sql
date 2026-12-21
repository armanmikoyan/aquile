-- Removing a private file and scheduling its cleanup commit together.
create table public.media_deletions (
 id uuid primary key,
 storage_key text not null,
 retry_after timestamptz not null default now()
);
alter table public.media_deletions enable row level security;
create index media_deletions_due on public.media_deletions(retry_after);
create function public.enqueue_media_delete() returns trigger language plpgsql as $$
begin
 insert into public.media_deletions(id,storage_key) values(old.id,old.storage_key);
 return old;
end $$;
create trigger enqueue_media_delete after delete on public.media_assets
for each row when (old.owner_user_id is not null) execute function public.enqueue_media_delete();

create table public.maintenance_schedule (
 name text primary key,
 next_run timestamptz not null
);
alter table public.maintenance_schedule enable row level security;

alter table public.generations add column request_hash text;
create table public.generation_receipts (
 user_id uuid not null references public.users(id) on delete cascade,
 idempotency_key text not null,
 generation_id uuid not null,
 expires_at timestamptz,
 primary key(user_id,idempotency_key)
);
alter table public.generation_receipts enable row level security;
create index generation_receipts_expiry on public.generation_receipts(expires_at) where expires_at is not null;
insert into public.generation_receipts(user_id,idempotency_key,generation_id)
select user_id,idempotency_key,id from public.generations;
