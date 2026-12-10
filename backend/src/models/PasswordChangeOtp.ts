import { Schema, model } from "mongoose";

const passwordChangeOtpSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    codeHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    attemptsRemaining: { type: Number, required: true, default: 5 },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "password_change_otps" },
);

passwordChangeOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordChangeOtp = model(
  "PasswordChangeOtp",
  passwordChangeOtpSchema,
);
