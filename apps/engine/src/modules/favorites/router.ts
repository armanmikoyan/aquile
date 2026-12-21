import { Router } from "express";
import { addFavorite, listFavorites, removeFavorite } from "./controller";

const router = Router();

router.get("/", listFavorites);
router.put("/:id", addFavorite);
router.delete("/:id", removeFavorite);

export default router;
