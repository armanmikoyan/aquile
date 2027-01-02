import type { EngineErrorResponse } from "@aquile/contracts/errors";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "@/infra/logger";
import { notFound as notFoundError } from "@/shared/utils";
import { messageOf, statusOf } from "./utils";

export const notFound: RequestHandler = (_request, _response, next) => {
  next(notFoundError("Not found"));
};

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const status = statusOf(error);

  if (status >= 500) logger.error({ err: error, status }, "Request failed");

  const body: EngineErrorResponse = {
    error: { message: messageOf(error, status), status },
  };

  response.status(status).json(body);
};
