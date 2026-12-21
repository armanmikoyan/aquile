import { query } from "@/infra/database";
import type { CatalogModelWithCost, ModelRow, UpsertProviderModelInput } from "./types";
import { mapModelRow } from "./utils";

const columns = `
  id,
  slug,
  name,
  summary,
  provider,
  provider_model_key,
  vendor_id,
  vendor_name,
  vendor_logo_url,
  supported_modes,
  supported_inputs,
  supported_tasks,
  input_slots,
  size_presets,
  resolutions,
  durations_seconds,
  aspect_ratios,
  supports_audio,
  provider_cost_micros,
  provider_cost_unit,
  sort_order,
  active,
  provider_available,
  updated_at
`;

export async function listActive(): Promise<CatalogModelWithCost[]> {
  const rows = await query<ModelRow>(
    `select ${columns}
     from generation_models
     where active and provider_available
     order by sort_order asc, name asc`,
  );

  return rows.map(mapModelRow);
}

export async function listAll(): Promise<CatalogModelWithCost[]> {
  const rows = await query<ModelRow>(
    `select ${columns}
     from generation_models
     order by sort_order asc, name asc`,
  );

  return rows.map(mapModelRow);
}

export async function findById(id: string): Promise<CatalogModelWithCost | null> {
  const rows = await query<ModelRow>(`select ${columns} from generation_models where id = $1`, [id]);

  return rows[0] ? mapModelRow(rows[0]) : null;
}

export async function findBySlug(slug: string): Promise<CatalogModelWithCost | null> {
  const rows = await query<ModelRow>(`select ${columns} from generation_models where slug = $1`, [slug]);

  return rows[0] ? mapModelRow(rows[0]) : null;
}

export async function setActive(id: string, active: boolean): Promise<CatalogModelWithCost | null> {
  const rows = await query<ModelRow>(
    `update generation_models
     set active = $2, updated_at = now()
     where id = $1
     returning ${columns}`,
    [id, active],
  );

  return rows[0] ? mapModelRow(rows[0]) : null;
}

export async function upsertProviderModels(
  inputs: readonly UpsertProviderModelInput[],
): Promise<CatalogModelWithCost[]> {
  if (!inputs.length) return [];
  const params: unknown[] = [];
  const tuples = inputs.map((input) => {
    const values = [
      input.slug,
      input.name,
      input.summary ?? "",
      input.provider,
      input.providerModelKey,
      input.vendor?.id ?? null,
      input.vendor?.name ?? null,
      input.vendor?.logoUrl ?? null,
      input.capabilities.modes,
      input.capabilities.inputs,
      input.capabilities.tasks,
      JSON.stringify(input.capabilities.inputSlots),
      input.capabilities.resolutions,
      input.capabilities.durationsSeconds,
      input.capabilities.aspectRatios,
      input.capabilities.audio,
      input.providerCostMicros,
      input.providerCostUnit,
      input.sortOrder ?? 0,
      input.active ?? true,
      JSON.stringify(input.presets ?? []),
    ];
    const slots = values.map((value) => `$${params.push(value)}`);
    return `(${slots.join(", ")}, now())`;
  });
  const rows = await query<ModelRow>(
    `insert into generation_models (
       slug,
       name,
       summary,
       provider,
       provider_model_key,
       vendor_id,
       vendor_name,
       vendor_logo_url,
       supported_modes,
       supported_inputs,
       supported_tasks,
       input_slots,
       resolutions,
       durations_seconds,
       aspect_ratios,
       supports_audio,
       provider_cost_micros,
       provider_cost_unit,
       sort_order,
       provider_available,
       size_presets,
       updated_at
     )
     values ${tuples.join(", ")}
     on conflict (provider, provider_model_key) do update set
       vendor_id = excluded.vendor_id,
       vendor_name = excluded.vendor_name,
       vendor_logo_url = excluded.vendor_logo_url,
       supported_modes = excluded.supported_modes,
       supported_inputs = excluded.supported_inputs,
       supported_tasks = excluded.supported_tasks,
       input_slots = excluded.input_slots,
       resolutions = excluded.resolutions,
       durations_seconds = excluded.durations_seconds,
       aspect_ratios = excluded.aspect_ratios,
       supports_audio = excluded.supports_audio,
       provider_cost_micros = excluded.provider_cost_micros,
       provider_cost_unit = excluded.provider_cost_unit,
       provider_available = excluded.provider_available,
       size_presets = excluded.size_presets,
       updated_at = now()
     returning ${columns}`,
    params,
  );
  return rows.map(mapModelRow);
}
