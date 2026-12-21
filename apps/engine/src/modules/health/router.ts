import { Router } from "express";
import { getHealth, getLiveness } from "./controller";

const router = Router();

router.get("/", getHealth);
router.get("/live", getLiveness);

export default router;
