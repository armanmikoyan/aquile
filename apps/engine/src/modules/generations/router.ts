import { Router } from "express";
import { createGeneration, deleteGeneration, getGeneration, listGenerations, getHistory } from "./controller";

const router = Router();

router.post("/", createGeneration);
router.get("/", listGenerations);
router.get("/history", getHistory);
router.delete("/:id", deleteGeneration);
router.get("/:id", getGeneration);

export default router;
