import { Router } from "express";
import {
  addFavorite,
  completeUpload,
  deleteAsset,
  downloadAsset,
  getAsset,
  listAssets,
  removeFavorite,
  requestUpload,
} from "./controller";

const router = Router();

router.get("/", listAssets);
router.post("/uploads", requestUpload);
router.post("/:id/complete", completeUpload);
router.put("/:id/favorite", addFavorite);
router.delete("/:id/favorite", removeFavorite);
router.delete("/:id", deleteAsset);
router.get("/:id/download", downloadAsset);
router.get("/:id", getAsset);

export default router;
