import { describe, expect, it, vi } from "vitest";
import { listActive, setActive, upsertProviderModels } from "./repository";
import type { ModelRow } from "./types";
import { mapModelRow } from "./utils";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/infra/database", () => ({ query }));

const disabled: ModelRow = {
  id: "model-id",
  slug: "nano-banana-2",
  name: "Nano Banana 2",
  summary: "",
  provider: "runware",
  provider_model_key: "google:4@3",
  vendor_id: null,
  vendor_name: null,
  vendor_logo_url: null,
  supported_modes: ["image"],
  supported_tasks: ["text_to_image"],
  supported_inputs: [],
  input_slots: [],
  resolutions: ["0.5K"],
  durations_seconds: [],
  aspect_ratios: ["3:2"],
  size_presets: [{ resolution: "0.5K", aspectRatio: "3:2", width: 632, height: 424 }],
  supports_audio: false,
  sort_order: 10,
  active: false,
  provider_available: true,
  updated_at: "2026-12-21T00:00:00.000Z",
};

describe("catalog availability", () => {
  it("syncs upstream availability and pixels without overwriting a concurrent operator disable", async () => {
    query.mockResolvedValueOnce([disabled]);
    const input = { ...mapModelRow(disabled), active: true };
    const [model] = await upsertProviderModels([input, { ...input, providerModelKey: "another" }]);
    const [sql, params] = query.mock.lastCall!;

    expect(sql).toContain("provider_available = excluded.provider_available");
    const update = sql.split("do update set")[1]!;
    expect(update).not.toMatch(/\b(active|name|slug|summary|sort_order|price|cost)\s*=/);
    expect(sql).toContain("size_presets = excluded.size_presets");
    expect(query).toHaveBeenCalledOnce();
    expect(params).toContain("another");
    expect(params).toContain(JSON.stringify(disabled.size_presets));
    expect(model).toMatchObject({ active: false, presets: disabled.size_presets });
  });

  it("cannot expose an unavailable model by manually enabling it", async () => {
    query.mockResolvedValueOnce([{ ...disabled, active: true, provider_available: false }]);
    await expect(setActive(disabled.id, true)).resolves.toMatchObject({ active: false });
    expect(query.mock.lastCall![0]).not.toMatch(/provider_available\s*=/);
    query.mockResolvedValueOnce([]);
    await listActive();
    expect(query.mock.lastCall![0]).toContain("where active and provider_available");
  });
});

it("maps a public UUID to the local row without trusting stored settings or enabling disabled jobs", async () => {
  const { findById } = await import("./repository");
  const { bySlug } = await import("./manifest");
  const pinned = bySlug.get(disabled.slug)!;
  query.mockResolvedValueOnce([{ ...disabled, slug: "legacy-name" }]);
  const bound = await findById(pinned.id);
  expect(bound).toMatchObject({ id: disabled.id, active: false, capabilities: pinned.capabilities });
  expect(query.mock.lastCall![0]).not.toContain("supported_modes");
  expect(query.mock.lastCall![1]).toEqual([pinned.provider, pinned.providerModelKey]);
  query.mockResolvedValueOnce([{ ...disabled, provider_model_key: "wrong" }]);
  expect(await findById(pinned.id)).toBeNull();
});
