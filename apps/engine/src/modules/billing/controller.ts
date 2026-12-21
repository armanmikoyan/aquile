import type { Request, Response } from "express";
import { badRequest, parsePageQuery, unauthorized } from "@/shared/utils";
import { BILLING_ERRORS } from "./constants";
import * as service from "./service";
import { parseTopUpBody } from "./utils";

export async function getBalance(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const balance = await service.getBalance(auth.userId);

  response.status(200).json({ balance });
}

export async function listTransactions(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const parsed = parsePageQuery(request.query);

  if (!parsed.ok) throw badRequest(parsed.message);

  const page = await service.listTransactions(auth.userId, parsed.value);

  response.status(200).json(page);
}

export async function createTopUp(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const parsed = parseTopUpBody(request.body);

  if (!parsed.ok) throw badRequest(parsed.message);

  const checkout = await service.createTopUp(auth.userId, parsed.value);

  response.status(201).json(checkout);
}

export async function getTopUp(request: Request<{ transactionId: string }>, response: Response) {
  if (!request.auth) throw unauthorized();
  const topUp = await service.getTopUp(request.auth.userId, request.params.transactionId);
  response.set("Cache-Control", "private, no-store").json(topUp);
}

export async function confirmTopUp(request: Request, response: Response) {
  const auth = request.auth;

  if (!auth) throw unauthorized();

  const transactionId = request.params.transactionId;

  if (typeof transactionId !== "string" || transactionId.trim() === "") {
    throw badRequest(BILLING_ERRORS.paymentNotFound);
  }

  const balance = await service.confirmTopUp(auth.userId, transactionId);

  response.status(200).json({ balance });
}

export async function paddleWebhook(request: Request, response: Response) {
  const signature = request.header("Paddle-Signature");
  const rawBody = request.rawBody;

  if (!signature || !rawBody) throw badRequest(BILLING_ERRORS.invalidWebhook);

  await service.handlePaddleWebhook(rawBody.toString("utf8"), signature);

  response.status(200).json({ received: true });
}
