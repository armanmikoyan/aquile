import type { GenerationHistory } from "@aquile/contracts/generations";
import type { GenerationView } from "./types";
import type { Request, Response } from "express";
import { badRequest, unauthorized } from "@/shared/utils";
import { IDEMPOTENCY_HEADER } from "./constants";
import * as service from "./service";
import { parseCreateRequest, parseGenerationListQuery, parseIdempotencyKey } from "./utils";

export async function createGeneration(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const key = parseIdempotencyKey(request.headers[IDEMPOTENCY_HEADER]);

  if (!key.ok) throw badRequest(key.message);

  const parsed = parseCreateRequest(request.body);

  if (!parsed.ok) throw badRequest(parsed.message);

  const generation = await service.createGeneration(auth.userId, key.value, parsed.value);

  response.status(202).json({ generation });
}

export async function getHistory(request: Request, response: Response) {
  const auth = request.auth;
  if (!auth) throw unauthorized();

  const parsed = parseGenerationListQuery(request.query);
  if (!parsed.ok) throw badRequest(parsed.message);
  const { mode, limit, cursor, status, ids } = parsed.value;
  if (!mode || cursor || status || ids) throw badRequest("Expected a generation mode and optional limit.");

  const page = await service.getHistory(auth.userId, mode, limit);
  response.status(200).json({ ...page, ownerId: auth.userId } satisfies GenerationHistory<GenerationView>);
}

export async function listGenerations(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const parsed = parseGenerationListQuery(request.query);

  if (!parsed.ok) throw badRequest(parsed.message);

  const page = await service.listGenerations(auth.userId, parsed.value);

  response.status(200).json(page);
}

export async function deleteGeneration(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  await service.deleteGeneration(auth.userId, request.params.id);

  response.status(204).end();
}

export async function getGeneration(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const generation = await service.getGeneration(auth.userId, request.params.id);

  response.status(200).json({ generation });
}
