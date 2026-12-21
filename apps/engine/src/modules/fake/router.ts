import { Router } from "express";
import { runNextJob, topUp } from "./controller";

const router = Router();

router.post("/top-ups", topUp);
router.post("/job-runs", runNextJob);

export default router;
