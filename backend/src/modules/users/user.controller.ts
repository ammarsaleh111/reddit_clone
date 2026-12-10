import type { Request, Response } from "express";
import { AppError } from "../../lib/AppError.js";
import { isDuplicateKeyError } from "../../lib/mongoErrors.js";
import { User } from "../../models/User.js";
import { toPublicUser } from "../auth/auth.service.js";
import {
  updateProfileSchema,
  usernameParamSchema,
} from "./user.validation.js";

export async function getProfile(req: Request, res: Response) {
  const { username } = usernameParamSchema.parse(req.params);
  const user = await User.findOne({ username, status: "active" });

  if (!user) {
    throw new AppError(404, "Profile not found");
  }

  const { id, username: name, avatar, bio, createdAt } = toPublicUser(user);
  res.status(200).json({
    success: true,
    data: {
      profile: { id, username: name, avatar, bio, createdAt },
    },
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
