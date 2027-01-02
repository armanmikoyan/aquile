-- Existing work stays with the legacy dispatcher until drained. A non-null
-- environment binds a generation to one of the two private pg-boss schemas.
alter table public.generations
  add column queue_environment text check (queue_environment in ('development', 'production'));
