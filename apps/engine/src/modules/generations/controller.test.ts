import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMock = vi.hoisted(() => ({
  createGeneration: vi.fn(),
  listGenerations: vi.fn(),
  getHistory: vi.fn(),
  getGeneration: vi.fn(),
  deleteGeneration: vi.fn(),
}));

vi.mock("./service", () => serviceMock);

import { createGeneration, deleteGeneration, getGeneration, listGenerations, getHistory } from "./controller";

const USER = "11111111-1111-4111-8111-111111111111";
const auth = { userId: USER };

const body = {
  kind: "create",
  prompt: "a lighthouse",
  modelId: "runware:kling",
  settings: { mode: "image", resolution: "1024", aspectRatio: "1:1" },
};

function createResponse() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));

  return { response: { status } as unknown as Response, status, json };
}

describe("generation controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scopes history to the caller and only accepts a first page for one mode", async () => {
    const { response, json } = createResponse();
    const page = { generations: [], nextCursor: null };
    serviceMock.getHistory.mockResolvedValue(page);
    await getHistory({ auth, query: { mode: "video", limit: "12" } } as unknown as Request, response);
    expect(serviceMock.getHistory).toHaveBeenCalledWith(USER, "video", 12);
    expect(json).toHaveBeenCalledWith({ ...page, ownerId: USER });
    for (const query of [{}, { mode: "video", status: "active" }, { mode: "invalid" }]) {
      await expect(getHistory({ auth, query } as unknown as Request, response)).rejects.toMatchObject({ status: 400 });
    }
  });

  it("accepts a generation with 202", async () => {
    serviceMock.createGeneration.mockResolvedValue({ id: "g" });
    const { response, status, json } = createResponse();

    await createGeneration({ auth, headers: { "idempotency-key": "key-1" }, body } as unknown as Request, response);

    expect(serviceMock.createGeneration).toHaveBeenCalledWith(
      USER,
      "key-1",
      expect.objectContaining({ kind: "create" }),
    );
    expect(status).toHaveBeenCalledWith(202);
    expect(json).toHaveBeenCalledWith({ generation: { id: "g" } });
  });

  it("requires an Idempotency-Key header", async () => {
    const { response } = createResponse();

    await expect(createGeneration({ auth, headers: {}, body } as unknown as Request, response)).rejects.toMatchObject({
      status: 400,
    });
    expect(serviceMock.createGeneration).not.toHaveBeenCalled();
  });

  it("rejects an invalid body with 400", async () => {
    const { response } = createResponse();

    await expect(
      createGeneration(
        { auth, headers: { "idempotency-key": "key-1" }, body: { ...body, kind: "x" } } as unknown as Request,
        response,
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("requires a signed-in user", async () => {
    const { response } = createResponse();

    await expect(listGenerations({ query: {} } as unknown as Request, response)).rejects.toMatchObject({ status: 401 });
  });

  it("lists the user's page", async () => {
    serviceMock.listGenerations.mockResolvedValue({ generations: [], nextCursor: null, total: 0 });
    const { response, status } = createResponse();

    await listGenerations({ auth, query: { limit: "5" } } as unknown as Request, response);

    expect(serviceMock.listGenerations).toHaveBeenCalledWith(USER, {
      limit: 5,
      cursor: null,
      status: null,
      mode: null,
    });
    expect(status).toHaveBeenCalledWith(200);
  });

  it("forwards the active status filter", async () => {
    serviceMock.listGenerations.mockResolvedValue({ generations: [], nextCursor: null, total: 0 });
    const { response } = createResponse();

    await listGenerations({ auth, query: { status: "active" } } as unknown as Request, response);

    expect(serviceMock.listGenerations).toHaveBeenCalledWith(USER, {
      limit: 20,
      cursor: null,
      status: "active",
      mode: null,
    });
  });

  it("replies with one generation", async () => {
    serviceMock.getGeneration.mockResolvedValue({ id: "g" });
    const { response, json } = createResponse();

    await getGeneration({ auth, params: { id: "g" } } as unknown as Request<{ id: string }>, response);

    expect(serviceMock.getGeneration).toHaveBeenCalledWith(USER, "g");
    expect(json).toHaveBeenCalledWith({ generation: { id: "g" } });
  });

  it("removes a finished generation with 204", async () => {
    serviceMock.deleteGeneration.mockResolvedValue(undefined);
    const end = vi.fn();
    const status = vi.fn(() => ({ end }));

    await deleteGeneration(
      { auth, params: { id: "g" } } as unknown as Request<{ id: string }>,
      {
        status,
      } as unknown as Response,
    );

    expect(serviceMock.deleteGeneration).toHaveBeenCalledWith(USER, "g");
    expect(status).toHaveBeenCalledWith(204);
    expect(end).toHaveBeenCalled();
  });

  it("requires authentication to remove a generation", async () => {
    await expect(
      deleteGeneration({ params: { id: "g" } } as unknown as Request<{ id: string }>, {} as Response),
    ).rejects.toMatchObject({ status: 401 });
    expect(serviceMock.deleteGeneration).not.toHaveBeenCalled();
  });
});
