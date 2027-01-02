-- Stop writers during the upgrade. Each deployment owns its retry keys.
alter table public.generation_receipts
  add column deployment text check (deployment in ('development', 'production'));

update public.generation_receipts r
set deployment = g.deployment
from public.generations g
where r.generation_id = g.id;

alter table public.generation_receipts drop constraint generation_receipts_pkey;

-- A deleted generation no longer tells us its deployment. Keep its replay
-- protection on both sides until the original expiry.
insert into public.generation_receipts (user_id, idempotency_key, generation_id, expires_at, deployment)
select user_id, idempotency_key, generation_id, expires_at, 'development'
from public.generation_receipts where deployment is null;

update public.generation_receipts set deployment = 'production' where deployment is null;
alter table public.generation_receipts
  alter column deployment set not null,
  add primary key (deployment, user_id, idempotency_key);

alter table public.generations
  drop constraint generations_user_id_idempotency_key_key,
  add unique (deployment, user_id, idempotency_key);
