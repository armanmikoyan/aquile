import { Router } from "express";
import { topUp } from "./controller";

const router = Router();

router.post("/top-ups", topUp);

export default router;
