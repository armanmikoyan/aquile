-- Retire the seven standalone stills, retaining the underlying assets for
-- video posters, saved references and existing favorites.
update public.site_entries as site
set data = jsonb_set(data, '{items}', coalesce((
  select jsonb_agg(item order by pos)
  from jsonb_array_elements(site.data -> 'items') with ordinality as entries(item, pos)
  where (item ->> 'kind' = 'image' and item ->> 'assetId' in (
    '43ade39a-26cc-4402-9c05-1cecccad1d7b',
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000013',
    '10000000-0000-4000-8000-000000000023',
    '10000000-0000-4000-8000-000000000033'
  )) is not true
), '[]'::jsonb)), updated_at = now()
where key = 'explore' and jsonb_typeof(data -> 'items') = 'array';

update public.site_entries
set data = jsonb_set(jsonb_set(jsonb_set(data, '{imageTakes}', $json$[
  {
    "id": "alpine-sunrise",
    "title": "First Light",
    "prompt": "Hiker on a snowy summit above a sea of clouds at sunrise, burning orange sky, cinematic alpine landscape",
    "kind": "image",
    "category": "Nature",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "15 min ago",
    "assetId": "10000000-0000-4000-8000-000000000182"
  },
  {
    "id": "tiger-city-run",
    "title": "City Run",
    "prompt": "Tiger charging down a city crosswalk with motion blur, low wide-angle chase frame",
    "kind": "image",
    "category": "City",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "9 min ago",
    "assetId": "10000000-0000-4000-8000-000000000044"
  },
  {
    "id": "astronaut-orbit",
    "title": "Orbit Selfie",
    "prompt": "Astronaut in a matte black suit taking a selfie in orbit, Earth reflected in the visor, hard sci-fi anime realism",
    "kind": "image",
    "category": "Space",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "8 min ago",
    "assetId": "10000000-0000-4000-8000-000000000181"
  }
]$json$::jsonb), '{audioTakes}', $json$[
  {
    "id": "audio-1",
    "title": "Neon Alley VO",
    "posterAssetId": "10000000-0000-4000-8000-000000000044",
    "duration": "0:12",
    "createdAt": "4 min ago"
  },
  {
    "id": "audio-2",
    "title": "Orange Room Score",
    "posterAssetId": "10000000-0000-4000-8000-000000000195",
    "duration": "0:30",
    "createdAt": "22 min ago"
  },
  {
    "id": "audio-3",
    "title": "Last Light Ambience",
    "posterAssetId": "10000000-0000-4000-8000-000000000182",
    "duration": "0:18",
    "createdAt": "1 hr ago"
  },
  {
    "id": "audio-4",
    "title": "Orbit Theme",
    "posterAssetId": "10000000-0000-4000-8000-000000000181",
    "duration": "0:24",
    "createdAt": "3 hr ago"
  }
]$json$::jsonb), '{referenceSamples}', $json${
  "subject": "10000000-0000-4000-8000-000000000181",
  "scene": "10000000-0000-4000-8000-000000000044",
  "product": "10000000-0000-4000-8000-000000000045",
  "motion": "10000000-0000-4000-8000-000000000044"
}$json$::jsonb), updated_at = now()
where key = 'studio';

update public.site_entries
set data = jsonb_set(data, '{thumbnails}', $json$[
  {
    "id": "orange-room",
    "title": "Orange Room",
    "prompt": "Two men in tailored black and cream suits circling a suspended studio microphone against a tangerine backdrop, slow orbit",
    "kind": "video",
    "category": "Fashion",
    "model": "Aquile Motion Turbo",
    "cost": 0.34,
    "duration": "0:30",
    "createdAt": "18 min ago",
    "assetId": "10000000-0000-4000-8000-000000000021",
    "wallAssetId": "10000000-0000-4000-8000-000000000022",
    "posterAssetId": "10000000-0000-4000-8000-000000000023"
  },
  {
    "id": "ashfield",
    "title": "Ashfield",
    "prompt": "Armored knight on a white horse riding through a burning battlefield, embers and smoke, anamorphic cinematic",
    "kind": "video",
    "category": "Cinematic",
    "model": "Aquile Motion Turbo",
    "cost": 0.34,
    "duration": "0:17",
    "createdAt": "1 hr ago",
    "assetId": "10000000-0000-4000-8000-000000000031",
    "wallAssetId": "10000000-0000-4000-8000-000000000032",
    "posterAssetId": "10000000-0000-4000-8000-000000000033"
  },
  {
    "id": "tiger-city-run",
    "title": "City Run",
    "prompt": "Tiger charging down a city crosswalk with motion blur, low wide-angle chase frame",
    "kind": "image",
    "category": "City",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "9 min ago",
    "assetId": "10000000-0000-4000-8000-000000000044"
  }
]$json$::jsonb), updated_at = now()
where key = 'login';

update public.site_entries
set data = jsonb_set(data, '{megaMenus,2,previews}', $json$[
  {
    "id": "tiger-city-run",
    "title": "City Run",
    "prompt": "Tiger charging down a city crosswalk with motion blur, low wide-angle chase frame",
    "kind": "image",
    "category": "City",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "9 min ago",
    "assetId": "10000000-0000-4000-8000-000000000044"
  },
  {
    "id": "astronaut-orbit",
    "title": "Orbit Selfie",
    "prompt": "Astronaut in a matte black suit taking a selfie in orbit, Earth reflected in the visor, hard sci-fi anime realism",
    "kind": "image",
    "category": "Space",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "8 min ago",
    "assetId": "10000000-0000-4000-8000-000000000181"
  },
  {
    "id": "alpine-sunrise",
    "title": "First Light",
    "prompt": "Hiker on a snowy summit above a sea of clouds at sunrise, burning orange sky, cinematic alpine landscape",
    "kind": "image",
    "category": "Nature",
    "model": "Aquile Image Pro",
    "cost": 0.12,
    "createdAt": "15 min ago",
    "assetId": "10000000-0000-4000-8000-000000000182"
  },
  {
    "id": "orange-room",
    "title": "Orange Room",
    "prompt": "Two men in tailored black and cream suits circling a suspended studio microphone against a tangerine backdrop, slow orbit",
    "kind": "video",
    "category": "Fashion",
    "model": "Aquile Motion Turbo",
    "cost": 0.34,
    "duration": "0:30",
    "createdAt": "18 min ago",
    "assetId": "10000000-0000-4000-8000-000000000021",
    "wallAssetId": "10000000-0000-4000-8000-000000000022",
    "posterAssetId": "10000000-0000-4000-8000-000000000023"
  }
]$json$::jsonb), updated_at = now()
where key = 'nav' and data #>> '{megaMenus,2,key}' = 'audio';
