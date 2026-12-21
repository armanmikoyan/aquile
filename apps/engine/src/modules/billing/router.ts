import { Router } from "express";
import { auth } from "@/modules/auth";
import { getTopUp, confirmTopUp, createTopUp, getBalance, listTransactions, paddleWebhook } from "./controller";

const router = Router();

/** Provider callbacks are public; Paddle proves itself with a signature, not a session. */
router.post("/webhooks/paddle", paddleWebhook);

/** Everything below needs a signed-in user. */
router.use(auth.requireAuth);

router.get("/balance", getBalance);
router.get("/transactions", listTransactions);
router.get("/top-ups/:transactionId", getTopUp);
router.post("/top-ups", createTopUp);
router.post("/top-ups/:transactionId/reconciliations", confirmTopUp);

export default router;
