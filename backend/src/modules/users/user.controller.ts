import type { Request, Response } from "express";
import { AppError } from "../../lib/AppError.js";
import { requireAuthContext } from "../../lib/http.js";
import { isDuplicateKeyError } from "../../lib/mongoErrors.js";
import { User } from "../../models/User.js";
import { toPublicUser } from "../auth/auth.service.js";
import {
  updateProfileSchema,
  usernameParamSchema,
} from "./user.validation.js";
import {
  followProfile,
  getPublicProfile,
  listProfileComments,
  listProfileCommunities,
  listProfileConnections,
  unfollowProfile,
} from "./user.service.js";

export async function getProfile(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: { profile: await getPublicProfile(username, req.auth?.userId) },
  });
}

export async function getProfileComments(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await listProfileComments(username),
  });
}

export async function getProfileCommunities(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await listProfileCommunities(username),
  });
}

export async function getProfileFollowers(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await listProfileConnections(username, "followers"),
  });
}

export async function getProfileFollowing(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await listProfileConnections(username, "following"),
  });
}

export async function followUser(req: Request, res: Response) {
  const auth = requireAuthContext(req);
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await followProfile(username, auth.userId),
  });
}

export async function unfollowUser(req: Request, res: Response) {
  const auth = requireAuthContext(req);
  const { username } = usernameParamSchema.parse(req.params);
  res.status(200).json({
    success: true,
    data: await unfollowProfile(username, auth.userId),
  });
}

export async function updateProfile(req: Request, res: Response) {
  if (!req.auth) {
    throw new AppError(401, "Authentication required");
  }

  const input = updateProfileSchema.parse(req.body);

  try {
    const user = await User.findByIdAndUpdate(
      req.auth.userId,
      { $set: input },
      { new: true, runValidators: true },
    );

    if (!user) {
      throw new AppError(404, "User not found");
    }

    res.status(200).json({
      success: true,
      data: { user: toPublicUser(user) },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, "That username is already taken");
    }

    throw error;
  }
}
