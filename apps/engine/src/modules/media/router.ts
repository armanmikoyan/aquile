import { Router } from "express";
import {
  completeUpload,
  deleteAsset,
  downloadAsset,
  getAsset,
  getGenerationForAsset,
  listAssets,
  requestUpload,
} from "./controller";

const router = Router();

router.get("/", listAssets);
router.post("/uploads", requestUpload);
router.put("/uploads/:id/completion", completeUpload);
router.delete("/:id", deleteAsset);
router.get("/:id/download-url", downloadAsset);
router.get("/:id/generation", getGenerationForAsset);
router.get("/:id", getAsset);

export default router;
