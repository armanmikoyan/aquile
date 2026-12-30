update public.site_entries
set data = jsonb_set(jsonb_set(data, '{hero}', data #> '{thumbnails,0}'), '{thumbnails,0}', data -> 'hero'),
    updated_at = now()
where key = 'login'
  and data #>> '{hero,id}' = 'ashen-court'
  and data #>> '{thumbnails,0,id}' = 'wolf-oath';
