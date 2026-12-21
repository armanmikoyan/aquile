-- A signed adjustment can arrive before even the checkout insert. Keep the
-- provider IDs and tax-exclusive line subtotals independently of payments.
create table if not exists public.paddle_adjustments (
  adjustment_id text primary key,
  provider_transaction_id text not null,
  action text not null check (action in ('refund', 'chargeback', 'chargeback_reverse')),
  reversed boolean not null default false,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now()
);

create index if not exists paddle_adjustments_transaction_idx
  on public.paddle_adjustments (provider_transaction_id);

alter table public.paddle_adjustments enable row level security;

alter table public.payments
  add column if not exists reversed_cents bigint not null default 0
    check (reversed_cents between 0 and amount_cents),
  add column if not exists adjustment_revision integer not null default 0;

-- The old handler stored no adjustment IDs. Freeze its full reversals at
-- revision zero, including refunds that arrived before the credit. There is
-- no reliable way to distinguish those refunds from chargebacks retroactively.
update public.payments
set reversed_cents = amount_cents
where status = 'refunded' and adjustment_revision = 0 and reversed_cents = 0;

-- Old event IDs can include deliveries acknowledged without crediting or
-- matching a payment. Allow one replay through the new resource-level claims.
alter table public.processed_webhooks
  add column if not exists reconciled boolean not null default false;
