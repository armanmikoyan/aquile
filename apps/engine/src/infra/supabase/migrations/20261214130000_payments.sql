-- One row per Paddle checkout for a USD balance top-up. The ledger credits the
-- payment once; credited_at records that so a replayed webhook is a no-op.
-- amount_cents is the full top-up added to the balance; the processing fee and
-- tax are added at checkout and stored in raw. amount_micros is the balance
-- credit (USD cents -> USD micros). RLS is enabled without public policies; the
-- engine owns all reads and writes.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  provider text not null check (provider in ('paddle')),
  provider_transaction_id text not null unique,
  provider_customer_id text,
  status text not null check (status in ('created', 'completed', 'failed', 'refunded')),
  amount_micros bigint not null check (amount_micros > 0),
  amount_cents bigint not null check (amount_cents > 0),
  currency text not null check (currency in ('USD')),
  checkout_url text,
  raw jsonb,
  credited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_user_created_idx
  on public.payments (user_id, created_at desc, id desc);

alter table public.payments enable row level security;
