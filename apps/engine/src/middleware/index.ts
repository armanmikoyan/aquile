import compression from "compression";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { databaseTiming } from "@/infra/database/timing";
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
  (req, res, next) => {
    const stats = { queries: 0, queryMs: 0, acquireMs: 0 };
    res.locals.db = stats;
    databaseTiming.run(stats, next);
  },
  morgan<express.Request, express.Response>((tokens, req, res) => {
    const db = res.locals.db;
    const url = config.isProduction() ? req.path : req.originalUrl.split("?")[0];
    return `${req.method} ${url} ${res.statusCode} ${tokens["response-time"](req, res)}ms queries=${db.queries} db=${db.queryMs.toFixed(1)}ms acquire=${db.acquireMs.toFixed(1)}ms`;
  }),
];
