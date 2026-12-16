import argon2 from "argon2";
import nodemailer from "nodemailer";
import { createHmac, randomInt } from "node:crypto";
import { AppError } from "../../lib/AppError.js";
import { PasswordChangeOtp } from "../../models/PasswordChangeOtp.js";
import { Session } from "../../models/Sessions.js";
import { User } from "../../models/User.js";
import { createSession } from "../../lib/session.js";
import { env } from "../../config/env.js";

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function otpHashSecret(): string {
  const secret = env.OTP_HASH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new AppError(
      503,
      "Password verification is not configured. Set OTP_HASH_SECRET.",
    );
  }
  return secret;
}

function hashOtp(userId: string, code: string): string {
  return createHmac("sha256", otpHashSecret())
    .update(`${userId}:${code}`)
    .digest("hex");
}

function createMailer() {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim();
  const password = env.SMTP_PASSWORD;
  const from = env.SMTP_FROM?.trim() || user;

  if (!host || !user || !password || !from) {
    throw new AppError(
      503,
      "Email delivery is not configured. Set the SMTP environment variables.",
    );
  }

  const transporter = nodemailer.createTransport({
    host,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_PORT === 465,
    auth: { user, pass: password },
  });

  return { transporter, from };
}

export async function sendPasswordChangeOtp(userId: string): Promise<void> {
  const user = await User.findById(userId);
  if (!user || user.status !== "active") {
    throw new AppError(401, "Your account is not available");
  }

  const { transporter, from } = createMailer();
  const code = randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + OTP_LIFETIME_MS);

  await PasswordChangeOtp.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        codeHash: hashOtp(userId, code),
        expiresAt,
        attemptsRemaining: MAX_OTP_ATTEMPTS,
        consumedAt: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  try {
    await transporter.sendMail({
      from,
      to: user.email,
      subject: "Your Clauddit password verification code",
      text: `Your password verification code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    });
  } catch {
    console.error("Password verification email delivery failed.");
    throw new AppError(502, "Unable to send the verification email");
  }
}

export async function changePasswordWithOtp(
  userId: string,
  code: string,
  newPassword: string,
): Promise<string> {
  const user = await User.findOne({ _id: userId, status: "active" });
  if (!user) {
    throw new AppError(401, "Your account is not available");
  }

  const now = new Date();
  const otp = await PasswordChangeOtp.findOneAndUpdate(
    {
      userId: user._id,
      codeHash: hashOtp(userId, code),
      expiresAt: { $gt: now },
      attemptsRemaining: { $gt: 0 },
      consumedAt: null,
    },
    { $set: { consumedAt: now } },
    { new: true },
  );

  if (!otp) {
    await PasswordChangeOtp.updateOne(
      {
        userId: user._id,
        expiresAt: { $gt: now },
        attemptsRemaining: { $gt: 0 },
        consumedAt: null,
      },
      { $inc: { attemptsRemaining: -1 } },
    );
    throw new AppError(400, "The verification code is invalid or expired");
  }

  user.passwordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  await user.save();

  await Session.deleteMany({ userId: user._id });
  return createSession(user.id);
}
