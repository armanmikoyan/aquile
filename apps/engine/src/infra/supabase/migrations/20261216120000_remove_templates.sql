-- Templates are removed; generations start from prompts or uploaded inputs.
alter table public.generations drop column if exists template_id;

drop table if exists public.templates;
