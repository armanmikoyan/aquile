import { generations } from "@/modules/generations";
import type { AssetPage } from "@aquile/contracts/media";
import type { AssetView } from "./types";
import type { Request, Response } from "express";
import { badRequest, unauthorized } from "@/shared/utils";
import * as service from "./service";
import { parseMediaListQuery, parseUploadRequest } from "./utils";

export async function listAssets(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const parsed = parseMediaListQuery(request.query);

  if (!parsed.ok) throw badRequest(parsed.message);

  const page = await service.listAssets(auth.userId, parsed.value);

  response.status(200).json({ ...page, ownerId: auth.userId } satisfies AssetPage<AssetView>);
}

export async function requestUpload(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const parsed = parseUploadRequest(request.body);

  if (!parsed.ok) throw badRequest(parsed.message);

  const ticket = await service.requestUpload(auth.userId, parsed.value);

  response.status(201).json(ticket);
}

export async function completeUpload(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const asset = await service.completeUpload(auth.userId, request.params.id);

  response.status(200).json({ asset });
}

export async function deleteAsset(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  await service.deleteOwnedAsset(auth.userId, request.params.id);

  response.status(204).end();
}

export async function getAsset(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const asset = await service.getAsset(auth.userId, request.params.id);

  response.status(200).json({ asset });
}

export async function downloadAsset(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const asset = await service.getDownload(auth.userId, request.params.id);

  response.status(200).json({ asset });
}

export async function getGenerationForAsset(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const generation = await generations.getGenerationForAsset(auth.userId, request.params.id);

  response.status(200).json({ generation });
}
