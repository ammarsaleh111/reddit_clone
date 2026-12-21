
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { requireTrustedOrigin } from "../../middleware/requireTrustedOrigin.js";

import {
  createCommentController,
  getPostCommentsController,
  getCommentRepliesController,
  updateCommentController,
  deleteCommentController,
} from "./comment.controller.js";

const router = Router();

// Public routes (no login required)

router.get("/posts/:postId", getPostCommentsController);

router.get("/:id/replies", getCommentRepliesController);

// Protected routes (login required)

router.use(authenticate, requireTrustedOrigin);

router.post("/", createCommentController);

router.patch("/:id", updateCommentController);

router.delete("/:id", deleteCommentController);

export default router;
