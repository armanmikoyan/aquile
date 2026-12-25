import { byId, byProviderKey, bySlug, pinnedModels } from "./manifest";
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

// Database UUIDs are generated separately in every installation. Resolve them
// and the two live switches without reading mutable model settings or prices.
type Binding = Pick<ModelRow, "id" | "slug" | "provider" | "provider_model_key" | "active" | "provider_available">;
const bindingColumns = "id, slug, provider, provider_model_key, active, provider_available";
function bind(row: Binding): CatalogModelWithCost | null {
  const model = byProviderKey.get(row.provider_model_key);
  if (!model || model.provider !== row.provider) return null;
  return { ...model, id: row.id, active: row.active && row.provider_available };
}

export async function listActive(): Promise<CatalogModelWithCost[]> {
  const rows = await query<Binding>(
    `select ${bindingColumns} from generation_models where active and provider_available`,
  );
  const bindings = new Map(
    rows.filter((row) => row.provider === "runware").map((row) => [row.provider_model_key, row]),
  );
  return pinnedModels.flatMap((model) => {
    const row = bindings.get(model.providerModelKey);
    const bound = row && bind(row);
    return bound?.active ? [bound] : [];
  });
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
  const pinned = byId.get(id);
  if (pinned) return findBySlug(pinned.slug);
  const [row] = await query<Binding>(`select ${bindingColumns} from generation_models where id = $1`, [id]);
  if (!row) return null;
  const model = bind(row);
  if (model) return model;
  // A retired model can finish its previously accepted jobs, never a new quote.
  const [retired] = await query<ModelRow>(`select ${columns} from generation_models where id = $1`, [id]);
  return retired ? { ...mapModelRow(retired), active: false } : null;
}

export async function findBySlug(slug: string): Promise<CatalogModelWithCost | null> {
  // Local slugs can predate the public name. The provider/key pair is unique.
  const pinned = bySlug.get(slug);
  if (!pinned) return null;
  const [row] = await query<Binding>(
    `select ${bindingColumns} from generation_models where provider = $1 and provider_model_key = $2`,
    [pinned.provider, pinned.providerModelKey],
  );
  return row ? bind(row) : null;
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
