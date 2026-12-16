import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { optionalAuthenticate } from "../../middleware/optionalAuthenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";
import {
  followUser,
  getProfile,
  getProfileComments,
  getProfileCommunities,
  getProfileFollowers,
  getProfileFollowing,
  unfollowUser,
  updateProfile,
} from "./user.controller.js";

const router = Router();

router.get("/:username/comments", getProfileComments);
router.get("/:username/communities", getProfileCommunities);
router.get("/:username/followers", getProfileFollowers);
router.get("/:username/following", getProfileFollowing);
router.post(
  "/:username/follow",
  authenticate,
  requireTrustedOrigin,
  followUser,
);
router.delete(
  "/:username/follow",
  authenticate,
  requireTrustedOrigin,
  unfollowUser,
);
router.get("/:username", optionalAuthenticate, getProfile);
router.patch("/me", authenticate, requireTrustedOrigin, updateProfile);

export default router;
