import { Router } from "express";
import { getHealth, getLiveness, getWorkerReadiness } from "./controller";

const router = Router();

router.get("/", getHealth);
router.get("/ready", getHealth);
router.get("/worker", getWorkerReadiness);
router.get("/live", getLiveness);

export default router;
