-- Remove only the retired showcase clips, preserving the order of other entries.
update public.site_entries
set data = jsonb_set(data, '{items}', coalesce((
  select jsonb_agg(item order by pos)
  from jsonb_array_elements(data->'items') with ordinality as entries(item, pos)
  where coalesce(item->>'assetId', '') not in (
    '58f93caa-4c4a-5df6-832f-528cf63dea7f',
    '259fe20b-d28c-5a7c-ab32-9665381c3536',
    '2c505055-6c02-55d5-a309-d2bebc0653b2',
    '628ac783-13fb-5d8b-9e90-90764b46d705',
    '61af992b-13f7-58f4-89be-4c68ed7623b7',
    '0f0510ab-5b6b-5137-aea3-be288f054e01',
    '131bed8d-d883-5f48-af75-2e159b313da9',
    'dc78c5ba-66da-572b-8ba5-b664d9a13683',
    '53adc51c-1dd6-5296-9be8-86b4ec25333e',
    '67941234-d94d-527b-bfe0-3bfeb35448b8'
  )
), '[]'::jsonb)), updated_at = now()
where key = 'explore';

delete from public.media_assets
where owner_user_id is null and id in (
    '58f93caa-4c4a-5df6-832f-528cf63dea7f',
    '0a32355b-6c71-52f3-9244-7f0a5426a044',
    '1ce281e6-90e0-5849-94cb-dfc8b1de88cb',
    '259fe20b-d28c-5a7c-ab32-9665381c3536',
    '15c1eb70-f38a-5f59-a0fc-988d1209e5c4',
    '315c8c66-df44-5786-b274-172d6c9eb97d',
    '2c505055-6c02-55d5-a309-d2bebc0653b2',
    'b01d9968-7e13-5041-bccf-fb219667a406',
    'e8ca15c7-6901-5f35-a3ef-30e96d3b0a5a',
    '628ac783-13fb-5d8b-9e90-90764b46d705',
    '2f24b9f2-645d-5ed0-b2b8-7a28d651a1c7',
    'f3be4574-7eb5-5ca4-9cb4-b0b3ba95056b',
    '61af992b-13f7-58f4-89be-4c68ed7623b7',
    '0eca31cf-d441-5921-92d5-d7e5cfceb6e8',
    '75017bae-270d-5aa5-a7c5-da12ff69b8e3',
    '0f0510ab-5b6b-5137-aea3-be288f054e01',
    'f2361642-9d5b-526b-9432-9e64c400747e',
    '29f7515d-4d33-50c1-80ec-3f6518db2a6f',
    '131bed8d-d883-5f48-af75-2e159b313da9',
    'e25bd456-bca5-5565-833f-862b2e2eeeca',
    'b69e1cb4-5376-56af-8890-14673f9e0a95',
    'dc78c5ba-66da-572b-8ba5-b664d9a13683',
    '800a7cdb-4e58-5a40-9233-177b1e6f3437',
    '91f873db-f552-5358-b6d4-58565761e293',
    '53adc51c-1dd6-5296-9be8-86b4ec25333e',
    'a99ed416-271f-5ac6-8400-4c53e7951e1c',
    '7e9e18ab-a0e9-56fc-8061-fd3484316a8c',
    '67941234-d94d-527b-bfe0-3bfeb35448b8',
    '293221de-5adf-5005-9279-98088c6bf715',
    'd74b834e-2b5a-5e00-9b00-053f7a9fd1c9'
);
