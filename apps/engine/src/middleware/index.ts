import compression from "compression";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "@/infra/config";
import { corsMiddleware } from "./cors";

export const middleware: RequestHandler[] = [
  helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }),
  corsMiddleware,
  compression(),
  express.json({
    limit: "1mb",
    verify: (request, _response, buffer) => {
      request.rawBody = Buffer.from(buffer);
    },
  }),
  morgan(config.isProduction() ? "combined" : "dev"),
];
