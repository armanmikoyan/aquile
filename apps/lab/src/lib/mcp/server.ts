import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { engineRequest } from "@/lib/engine";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import type { EngineResult } from "@/lib/engine/types";
import type { Offering } from "@/lib/catalog/types";
import type { Grant } from "./access";

const modeSchema = z.enum(["image", "video", "audio"]);
const field = z.string().trim().min(1).max(100);
const settingsSchema = z.strictObject({
  mode: modeSchema,
  resolution: field,
  aspectRatio: field,
  durationSeconds: z.number().int().positive().optional(),
  audio: z.boolean().optional(),
  task: field.optional(),
});
const job = { modelId: field, settings: settingsSchema };
const read = { readOnlyHint: true, destructiveHint: false };
function result(value: unknown, isError = false) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }], isError };
}
function respond(response: EngineResult<unknown>) {
  return response.ok ? result(response.data) : result(response.message, true);
}

export function aquileServer(grant: Grant | null) {
  const server = new McpServer({ name: "aquile", version: "1.0.0" });
  server.registerTool(
    "list_models",
    {
      description:
        "Find available Aquile models and supported settings. Use the returned id for quotes and generation.",
      inputSchema: z.strictObject({ mode: modeSchema }),
      annotations: read,
    },
    async ({ mode }) => {
      const response = await engineRequest<{ offerings: Offering[] }>(ENGINE_PATHS.offerings + "?mode=" + mode);
      if (!response.ok) return respond(response);
      return result(
        response.data.offerings.map(({ model: { id, name, capabilities } }) => ({ id, name, capabilities })),
      );
    },
  );
  server.registerTool(
    "quote",
    {
      description:
        "Get the current cost for one generation without spending. One USD equals 1,000,000 micros. Supply textUnits for speech.",
      inputSchema: z.strictObject({ ...job, textUnits: z.number().int().positive().optional() }),
      annotations: read,
    },
    async ({ modelId, settings, textUnits }) => {
      const query = new URLSearchParams({ kind: "create", modelId });
      for (const [key, value] of Object.entries(settings)) query.set(key, String(value));
      if (textUnits) query.set("textUnits", String(textUnits));
      return respond(await engineRequest(ENGINE_PATHS.quote + "?" + query));
    },
  );
  if (!grant) return server;
  const token = grant.token;
  server.registerTool(
    "get_balance",
    {
      description: "Read the connected Aquile account balance in micros.",
      annotations: read,
      inputSchema: z.strictObject({}),
    },
    async () => respond(await engineRequest(ENGINE_PATHS.balance, { token })),
  );
  server.registerTool(
    "get_generation",
    {
      description: "Check one generation by ID and retrieve its output link when ready.",
      annotations: read,
      inputSchema: z.strictObject({ id: z.uuid() }),
    },
    async ({ id }) => respond(await engineRequest(ENGINE_PATHS.generations + "?ids=" + id, { token })),
  );
  if (grant.limit > 0)
    server.registerTool(
      "generate",
      {
        description:
          "Spend credits for one job. Quote first and ask for confirmation. This key allows one job up to " +
          grant.limit +
          " micros. Reuse identical arguments on retry.",
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        inputSchema: z.strictObject({
          ...job,
          prompt: z.string().min(1).max(16000),
          maxPriceMicros: z.number().int().nonnegative().max(grant.limit),
          inputs: z
            .array(z.strictObject({ assetId: z.uuid(), role: field }))
            .max(30)
            .optional(),
        }),
      },
      async (args) =>
        respond(
          await engineRequest(ENGINE_PATHS.generations, {
            token,
            method: "POST",
            headers: { "Idempotency-Key": "mcp-" + grant.id },
            body: { kind: "create", ...args, inputs: args.inputs ?? [] },
          }),
        ),
    );
  return server;
}
