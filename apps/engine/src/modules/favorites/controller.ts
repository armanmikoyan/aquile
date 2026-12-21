import type { AssetPage } from "@aquile/contracts/media";
import type { AssetView } from "@/modules/media";
import type { Request, Response } from "express";
import { badRequest, isUuid, parsePageQuery, unauthorized } from "@/shared/utils";
import * as service from "./service";

export async function listFavorites(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  if (request.query.fields === "id") {
    const ids = typeof request.query.ids === "string" ? request.query.ids.split(",") : [];
    if (!ids.length || ids.length > 100 || !ids.every(isUuid)) throw badRequest("Expected 1 to 100 asset IDs.");
    response.status(200).json(await service.listFavoriteIds(auth.userId, ids));
    return;
  }

  const parsed = parsePageQuery(request.query);

  if (!parsed.ok) throw badRequest(parsed.message);

  const page = await service.listFavorites(auth.userId, parsed.value);

  response.status(200).json({ ...page, ownerId: auth.userId } satisfies AssetPage<AssetView>);
}

export async function addFavorite(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  await service.addFavorite(auth.userId, request.params.id);

  response.status(204).end();
}

export async function removeFavorite(request: Request<{ id: string }>, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  await service.removeFavorite(auth.userId, request.params.id);

  response.status(204).end();
}
