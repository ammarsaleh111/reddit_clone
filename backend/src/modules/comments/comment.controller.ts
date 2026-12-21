
import type { RequestHandler } from "express";
import { AppError } from "../../lib/AppError.js";

import {
  createCommentSchema,
  updateCommentSchema,
  commentIdSchema,
  postIdSchema,
  paginationSchema,
} from "./comment.validation.js";

import {
  createComment,
  getPostComments,
  getCommentReplies,
  updateComment,
  deleteComment,
} from "./comment.service.js";

// POST: Create a comment or reply
export const createCommentController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.auth) {
      throw new AppError(401, "Authentication required");
    }

    const input = createCommentSchema.parse(req.body);

    const comment = await createComment({
      authorId: req.auth.userId,
      postId: input.post,
      content: input.content,
      parentId: input.parent,
    });

    res.status(201).json({
      success: true,
      data: { comment },
    });
  } catch (error) {
    next(error);
  }
};

// GET: Get comments belonging to a post
export const getPostCommentsController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const { postId } = postIdSchema.parse(req.params);
    const pagination = paginationSchema.parse(req.query);

    const result = await getPostComments(postId, pagination, req.auth?.userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET: Get replies belonging to a comment
export const getCommentRepliesController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const { id } = commentIdSchema.parse(req.params);
    const pagination = paginationSchema.parse(req.query);

    const result = await getCommentReplies(id, pagination, req.auth?.userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};



// PATCH: Edit your own comment
export const updateCommentController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.auth) {
      throw new AppError(401, "Authentication required");
    }

    const { id } = commentIdSchema.parse(req.params);
    const input = updateCommentSchema.parse(req.body);

    const comment = await updateComment(
      id,
      req.auth.userId,
      input.content,
    );

    res.status(200).json({
      success: true,
      data: { comment },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE: Delete your own comment
export const deleteCommentController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.auth) {
      throw new AppError(401, "Authentication required");
    }

    const { id } = commentIdSchema.parse(req.params);

    await deleteComment(id, req.auth.userId);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
