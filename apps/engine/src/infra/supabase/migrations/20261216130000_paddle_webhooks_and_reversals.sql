-- Paddle webhook events are recorded once by event id, and approved refunds or
-- chargebacks reverse a credited top-up through the ledger.
create table if not exists public.processed_webhooks (
  event_id text primary key,
  event_type text not null,
  occurred_at timestamptz not null,
  processed_at timestamptz not null default now()
);

alter table public.processed_webhooks enable row level security;

alter table public.transactions drop constraint if exists transactions_type_check;

alter table public.transactions
  add constraint transactions_type_check
  check (type in ('top_up', 'reserve', 'capture', 'release', 'refund', 'top_up_reversal'));
