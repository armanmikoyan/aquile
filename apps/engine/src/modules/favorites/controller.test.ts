import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMock = vi.hoisted(() => ({
  listFavorites: vi.fn(),
  listFavoriteIds: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}));

vi.mock("./service", () => serviceMock);

import { addFavorite, listFavorites, removeFavorite } from "./controller";

const auth = { userId: "11111111-1111-4111-8111-111111111111", authSubject: "subject" };
const ASSET_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function createResponse() {
  const json = vi.fn();
  const end = vi.fn();
  const status = vi.fn(() => ({ json, end }));

  return { response: { status } as unknown as Response, status, json };
}

describe("favorites controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists a page for the signed-in user", async () => {
    const page = { assets: [{ id: ASSET_ID }], nextCursor: null };
    serviceMock.listFavorites.mockResolvedValue(page);
    const { response, status, json } = createResponse();

    await listFavorites({ auth, query: { limit: "12" } } as unknown as Request, response);

    expect(serviceMock.listFavorites).toHaveBeenCalledWith(auth.userId, { limit: 12, cursor: null });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ ...page, ownerId: auth.userId });
  });

  it("rejects a malformed page query", async () => {
    const { response } = createResponse();

    await expect(listFavorites({ auth, query: { limit: "0" } } as unknown as Request, response)).rejects.toMatchObject({
      status: 400,
    });
    expect(serviceMock.listFavorites).not.toHaveBeenCalled();
  });

  it("lists the liked ids for the board", async () => {
    serviceMock.listFavoriteIds.mockResolvedValue({ ids: [ASSET_ID] });
    const { response, json } = createResponse();

    await listFavorites({ auth, query: { fields: "id", ids: ASSET_ID } } as unknown as Request, response);

    expect(serviceMock.listFavoriteIds).toHaveBeenCalledWith(auth.userId, [ASSET_ID]);
    expect(json).toHaveBeenCalledWith({ ids: [ASSET_ID] });
  });

  it("likes and unlikes for the signed-in user, replying 204", async () => {
    const liked = createResponse();
    const unliked = createResponse();
    const request = { auth, params: { id: ASSET_ID } } as unknown as Request<{ id: string }>;

    await addFavorite(request, liked.response);
    await removeFavorite(request, unliked.response);

    expect(serviceMock.addFavorite).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(serviceMock.removeFavorite).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(liked.status).toHaveBeenCalledWith(204);
    expect(unliked.status).toHaveBeenCalledWith(204);
  });

  it("replies 401 without a signed-in user", async () => {
    const { response } = createResponse();

    await expect(listFavorites({ query: {} } as Request, response)).rejects.toMatchObject({ status: 401 });
    await expect(
      listFavorites({ query: { fields: "id", ids: ASSET_ID } } as unknown as Request, response),
    ).rejects.toMatchObject({
      status: 401,
    });
    await expect(
      addFavorite({ params: { id: ASSET_ID } } as unknown as Request<{ id: string }>, response),
    ).rejects.toMatchObject({ status: 401 });
  });
});
