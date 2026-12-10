
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  register,
  login,
  logout,
  getMe,
} from "./auth.controller.js";
import {
  beginGoogleSignIn,
  completeGoogleSignIn,
  confirmPasswordChange,
  requestPasswordChangeCode,
} from "./auth-extra.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

const passwordCodeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification codes requested. Try again later.",
  },
});

const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification attempts. Try again later.",
  },
});

router.get("/google", beginGoogleSignIn);
router.get("/google/callback", completeGoogleSignIn);

router.post(
  "/register",
  requireTrustedOrigin,
  authLimiter,
  register,
);

router.post(
  "/login",
  requireTrustedOrigin,
  authLimiter,
  login,
);

router.post(
  "/logout",
  requireTrustedOrigin,
  logout,
);

router.post(
  "/password-change/request-otp",
  authenticate,
  requireTrustedOrigin,
  passwordCodeLimiter,
  requestPasswordChangeCode,
);

router.post(
  "/password-change/confirm",
  authenticate,
  requireTrustedOrigin,
  passwordChangeLimiter,
  confirmPasswordChange,
);

router.get("/me", authenticate, getMe);

export default router;
