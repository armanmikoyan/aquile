/** Ready library items include the originating generation for the viewer. */
export const columns = `
  id,
  owner_user_id,
  kind,
  origin,
  content_type,
  size_bytes,
  storage_key,
  width,
  height,
  duration_ms,
  aspect_ratio,
  completed_at,
  created_at
`;

export const selectColumns = `${columns},
  (
    select json_build_object(
      'id', g.id,
      'prompt', g.prompt,
      'task', g.settings->>'task',
      'modelId', g.model_id,
      'modelName', m.name,
      'inputs', coalesce((
        select json_agg(json_build_object(
          'assetId', elem->>'assetId',
          'role', elem->>'role',
          'kind', input_asset.kind
        ))
        from jsonb_array_elements(g.inputs) as elem
        left join media_assets input_asset on input_asset.id = (elem->>'assetId')::uuid
      ), '[]'::json)
    )
    from generations g
    left join generation_models m on m.id = g.model_id
    where g.output_asset_id = media_assets.id
      and g.user_id = media_assets.owner_user_id
      and g.status = 'succeeded'
    limit 1
  ) as generation
`;
