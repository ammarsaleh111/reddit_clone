import { z } from "zod";

export const changePasswordSchema = z
  .object({
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit email code."),
    newPassword: z.string().min(8).max(128),
  })
  .strict();
