import { z } from "zod";

const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(30)
  .regex(
    /^[a-zA-Z0-9_]+$/,
    "Username can contain letters, numbers, and underscores only",
  )
  .transform((value) => value.toLowerCase());

const avatarSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Avatar must be a valid http:// or https:// URL.")
  .nullable()
  .or(z.literal("").transform(() => null));

export const usernameParamSchema = z.object({
  username: usernameSchema,
});

export const updateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    bio: z.string().trim().max(500, "Bio cannot exceed 500 characters.").optional(),
    avatar: avatarSchema.optional(),
  })
  .strict()
  .refine(
    (profile) => Object.values(profile).some((value) => value !== undefined),
    "At least one profile field must be provided.",
  );
