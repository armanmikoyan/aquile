import { Router } from "express";
import { availability, getModel, listModels } from "./controller";

const router = Router();

router.get("/", listModels);
router.get("/availability", availability);
router.get("/:id", getModel);

export default router;
