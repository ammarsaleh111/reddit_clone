
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";

import {
  castVoteController,
  removeVoteController,
  getVoteSummaryController,
} from "./vote.controller.js";

const router = Router();


router.get("/:targetType/:targetId", authenticate, getVoteSummaryController);

// All routes below this point require authentication
// and a trusted origin.
router.use(authenticate, requireTrustedOrigin);

// Create or update a vote
router.post("/", castVoteController);

// Remove the current user's vote
router.delete("/:targetType/:targetId", removeVoteController);

export default router;
