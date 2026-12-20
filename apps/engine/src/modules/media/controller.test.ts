import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMock = vi.hoisted(() => ({
  listAssets: vi.fn(),
  requestUpload: vi.fn(),
  completeUpload: vi.fn(),
  deleteOwnedAsset: vi.fn(),
  getAsset: vi.fn(),
  getDownload: vi.fn(),
  setFavorite: vi.fn(),
}));

vi.mock("./service", () => serviceMock);

import {
  addFavorite,
  completeUpload,
  deleteAsset,
  downloadAsset,
  getAsset,
  listAssets,
  removeFavorite,
  requestUpload,
} from "./controller";

const auth = { userId: "11111111-1111-4111-8111-111111111111", authSubject: "subject" };
const ASSET_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function createResponse() {
  const json = vi.fn();
  const end = vi.fn();
  const status = vi.fn(() => ({ json, end }));

  return { response: { status } as unknown as Response, status, json, end };
}

describe("media controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes a parsed upload request for the signed-in user and replies 201", async () => {
    const ticket = { asset: { id: ASSET_ID }, upload: { url: "https://storage.test/upload" } };
    serviceMock.requestUpload.mockResolvedValue(ticket);
    const { response, status, json } = createResponse();
    const body = { contentType: "image/png", sizeBytes: 2048 };

    await requestUpload({ auth, body } as unknown as Request, response);

    expect(serviceMock.requestUpload).toHaveBeenCalledWith(auth.userId, body);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(ticket);
  });

  it("rejects a malformed upload body with 400 without calling the service", async () => {
    const { response } = createResponse();

    await expect(
      requestUpload({ auth, body: { contentType: "image/png" } } as unknown as Request, response),
    ).rejects.toMatchObject({ status: 400 });
    expect(serviceMock.requestUpload).not.toHaveBeenCalled();
  });

  it("replies 401 without a signed-in user", async () => {
    const { response } = createResponse();

    await expect(
      getAsset({ params: { id: ASSET_ID } } as unknown as Request<{ id: string }>, response),
    ).rejects.toMatchObject({ status: 401 });
    expect(serviceMock.getAsset).not.toHaveBeenCalled();
  });

  it("completes and reads an asset by id for the signed-in user", async () => {
    serviceMock.completeUpload.mockResolvedValue({ id: ASSET_ID, status: "ready" });
    serviceMock.getAsset.mockResolvedValue({ id: ASSET_ID, status: "ready" });
    const completed = createResponse();
    const read = createResponse();
    const request = { auth, params: { id: ASSET_ID } } as unknown as Request<{ id: string }>;

    await completeUpload(request, completed.response);
    await getAsset(request, read.response);

    expect(serviceMock.completeUpload).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(serviceMock.getAsset).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(completed.json).toHaveBeenCalledWith({ asset: { id: ASSET_ID, status: "ready" } });
    expect(read.status).toHaveBeenCalledWith(200);
  });

  it("returns a ready asset download URL", async () => {
    serviceMock.getDownload.mockResolvedValue({ id: ASSET_ID, url: "https://storage.test/download" });
    const { response, status, json } = createResponse();
    const request = { auth, params: { id: ASSET_ID } } as unknown as Request<{ id: string }>;

    await downloadAsset(request, response);

    expect(serviceMock.getDownload).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ asset: { id: ASSET_ID, url: "https://storage.test/download" } });
  });

  it("saves and clears a favorite", async () => {
    const saved = createResponse();
    const cleared = createResponse();
    const request = { auth, params: { id: ASSET_ID } } as unknown as Request<{ id: string }>;

    await addFavorite(request, saved.response);
    await removeFavorite(request, cleared.response);

    expect(serviceMock.setFavorite).toHaveBeenNthCalledWith(1, auth.userId, ASSET_ID, true);
    expect(serviceMock.setFavorite).toHaveBeenNthCalledWith(2, auth.userId, ASSET_ID, false);
    expect(saved.status).toHaveBeenCalledWith(204);
    expect(cleared.status).toHaveBeenCalledWith(204);
  });

  it("removes an owned asset", async () => {
    const { response, status, end } = createResponse();
    const request = { auth, params: { id: ASSET_ID } } as unknown as Request<{ id: string }>;

    await deleteAsset(request, response);

    expect(serviceMock.deleteOwnedAsset).toHaveBeenCalledWith(auth.userId, ASSET_ID);
    expect(status).toHaveBeenCalledWith(204);
    expect(end).toHaveBeenCalled();
  });

  it("lists the signed-in user's ready assets", async () => {
    const page = { assets: [{ id: ASSET_ID, status: "ready" }], nextCursor: null };
    serviceMock.listAssets.mockResolvedValue(page);
    const { response, status, json } = createResponse();

    await listAssets({ auth, query: { limit: "10" } } as unknown as Request, response);

    expect(serviceMock.listAssets).toHaveBeenCalledWith(auth.userId, {
      limit: 10,
      cursor: null,
      kind: null,
      origin: null,
      favorite: null,
    });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith(page);
  });
});
