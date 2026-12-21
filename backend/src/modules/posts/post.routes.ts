import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../../middleware/authenticate.js";
import { optionalAuthenticate } from "../../middleware/optionalAuthenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";
import {
  createPostController,
  createProfilePostController,
  deletePostController,
  getFeedController,
  getPostController,
  listCommunityPostsController,
  listUserPostsController,
  summarizeMyPostsController,
  summarizePostController,
  updatePostController,
} from "./post.controller.js";

// Mounted at /api/v1, so these are full paths below that prefix.
const router = Router();

const summaryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => req.auth?.userId ?? "unknown",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many summary requests. Try again later.",
    },
  },
});

router.get("/feed", optionalAuthenticate, getFeedController);

router.post(
  "/users/me/posts/summary",
  authenticate,
  requireTrustedOrigin,
  summaryLimiter,
  summarizeMyPostsController,
);
router.post(
  "/posts",
  authenticate,
  requireTrustedOrigin,
  createProfilePostController,
);
router.get(
  "/users/:username/posts",
  optionalAuthenticate,
  listUserPostsController,
);

router.post(
  "/communities/:name/posts",
  authenticate,
  requireTrustedOrigin,
  createPostController,
);
router.get(
  "/communities/:name/posts",
  optionalAuthenticate,
  listCommunityPostsController,
);

router.post("/posts/:postId/summary", authenticate, requireTrustedOrigin, summaryLimiter, summarizePostController);
router.get("/posts/:postId", optionalAuthenticate, getPostController);
router.patch(
  "/posts/:postId",
  authenticate,
  requireTrustedOrigin,
  updatePostController,
);
router.delete(
  "/posts/:postId",
  authenticate,
  requireTrustedOrigin,
  deletePostController,
);

export default router;