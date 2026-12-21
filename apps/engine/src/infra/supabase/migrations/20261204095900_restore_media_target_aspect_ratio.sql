-- Fresh installs need this column before the two December 4 ratio checks.
-- Existing installations already have it; leave their values and checks alone.
alter table public.media_assets add column if not exists target_aspect_ratio text;
