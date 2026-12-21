
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { optionalAuthenticate } from "../../middleware/optionalAuthenticate.js";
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

router.get("/posts/:postId", optionalAuthenticate, getPostCommentsController);

router.get("/:id/replies", optionalAuthenticate, getCommentRepliesController);

// Protected routes (login required)

router.use(authenticate, requireTrustedOrigin);

router.post("/", createCommentController);

router.patch("/:id", updateCommentController);

router.delete("/:id", deleteCommentController);

export default router;
