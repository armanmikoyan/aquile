-- Corrections must be compensating entries. Preserve existing FK behavior
-- for deleted generations and account erasure.
create function public.protect_ledger_entry() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.generation_id is not null and new.generation_id is null
     and (to_jsonb(old) - 'generation_id') = (to_jsonb(new) - 'generation_id')
     and not exists (select 1 from public.generations where id = old.generation_id)
  then
    return new;
  end if;

  if tg_op = 'DELETE' and not exists (select 1 from public.users where id = old.user_id)
  then
    return old;
  end if;

  raise exception 'Ledger entries cannot be changed directly' using errcode = '23514';
end;
$$;

create trigger protect_ledger_entry before update or delete on public.transactions
for each row execute function public.protect_ledger_entry();
