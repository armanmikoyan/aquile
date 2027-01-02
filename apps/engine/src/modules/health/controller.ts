import { config } from "@/infra/config";
import { workerAvailable } from "@/infra/database/schedule";
import type { Request, Response } from "express";
import * as service from "./service";

export async function getHealth(_request: Request, response: Response) {
  response.set("Cache-Control", "no-store");

  const { statusCode, body } = await service.getHealth();

  response.status(statusCode).json(body);
}

export function getLiveness(_request: Request, response: Response) {
  response.set("Cache-Control", "no-store").status(204).end();
}

export async function getWorkerReadiness(_request: Request, response: Response) {
  const available = await workerAvailable(config.deployment()).catch(() => false);
  response
    .set("Cache-Control", "no-store")
    .status(available ? 204 : 503)
    .end();
}
