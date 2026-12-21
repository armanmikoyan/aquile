import { Router } from "express";
import {
  completeOAuthSignIn,
  getSessionUser,
  refreshSession,
  createSession,
  sendOtpCode,
  signOut,
  startGithubSignIn,
  startGoogleSignIn,
} from "./controller";

const router = Router();

router.post("/challenges", sendOtpCode);
router.post("/sessions", createSession);
router.get("/session", getSessionUser);
router.delete("/session", signOut);
router.post("/session/refreshes", refreshSession);
router.post("/oauth/google", startGoogleSignIn);
router.post("/oauth/github", startGithubSignIn);
router.post("/callback", completeOAuthSignIn);

export default router;
