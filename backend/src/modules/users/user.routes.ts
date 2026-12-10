import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";
import { getProfile, updateProfile } from "./user.controller.js";

const router = Router();

router.get("/:username", getProfile);
router.patch("/me", authenticate, requireTrustedOrigin, updateProfile);

export default router;
