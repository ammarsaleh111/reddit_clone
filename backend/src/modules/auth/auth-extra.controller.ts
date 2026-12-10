import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { AppError } from "../../lib/AppError.js";
import {
  createSession,
  COOKIE_NAME,
  revokeSession,
  setSessionCookie,
} from "../../lib/session.js";
import { env } from "../../config/env.js";
import {
  createGoogleAuthorizationUrl,
  createGoogleCodeChallenge,
  exchangeGoogleCode,
  findOrCreateGoogleUser,
} from "./google.service.js";
import { changePasswordSchema } from "./auth-extra.validation.js";
import {
  changePasswordWithOtp,
  sendPasswordChangeOtp,
} from "./password-change.service.js";

const GOOGLE_STATE_COOKIE = "community.google_state";
const GOOGLE_STATE_TTL_MS = 10 * 60 * 1000;

function googleStateCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google/callback",
    maxAge: GOOGLE_STATE_TTL_MS,
  };
}

function clearGoogleStateCookie(res: Response) {
  res.clearCookie(GOOGLE_STATE_COOKIE, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google/callback",
  });
}

function redirectToLoginWithOAuthError(res: Response) {
  const loginUrl = new URL("/login", env.CLIENT_URL);
  loginUrl.searchParams.set("oauthError", "google");
  res.redirect(loginUrl.toString());
}

export function beginGoogleSignIn(_req: Request, res: Response) {
  const state = randomBytes(32).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createGoogleCodeChallenge(verifier);
  const authorizationUrl = createGoogleAuthorizationUrl(state, challenge);

  res.cookie(GOOGLE_STATE_COOKIE, `${state}.${verifier}`, googleStateCookieOptions());
  res.redirect(authorizationUrl);
}

export async function completeGoogleSignIn(req: Request, res: Response) {
  const savedState = req.cookies?.[GOOGLE_STATE_COOKIE];
  clearGoogleStateCookie(res);

  try {
    const state = req.query.state;
    const code = req.query.code;
    const parts = typeof savedState === "string" ? savedState.split(".") : [];
    const expectedState = parts[0];
    const verifier = parts[1];

    if (
      typeof state !== "string" ||
      typeof code !== "string" ||
      !/^[a-f0-9]{64}$/.test(state) ||
      !/^[a-f0-9]{64}$/.test(expectedState ?? "") ||
      !expectedState ||
      !verifier ||
      !timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
    ) {
      throw new AppError(400, "Google sign-in state is invalid or expired");
    }

    const identity = await exchangeGoogleCode(code, verifier);
    const user = await findOrCreateGoogleUser(identity);
    if (user.status !== "active") {
      throw new AppError(403, "This account cannot sign in");
    }

    await revokeSession(req.cookies?.[COOKIE_NAME]);
    const token = await createSession(user.id);
    setSessionCookie(res, token);
    res.redirect(new URL("/profile", env.CLIENT_URL).toString());
  } catch (error) {
    if (!(error instanceof AppError)) {
      console.error("Google sign-in failed:", error);
    }
    redirectToLoginWithOAuthError(res);
  }
}

export async function requestPasswordChangeCode(req: Request, res: Response) {
  if (!req.auth) {
    throw new AppError(401, "Authentication required");
  }

  await sendPasswordChangeOtp(req.auth.userId);
  res.status(200).json({
    success: true,
    message: "A verification code has been sent to your account email.",
  });
}

export async function confirmPasswordChange(req: Request, res: Response) {
  if (!req.auth) {
    throw new AppError(401, "Authentication required");
  }

  const input = changePasswordSchema.parse(req.body);
  const token = await changePasswordWithOtp(
    req.auth.userId,
    input.code,
    input.newPassword,
  );
  setSessionCookie(res, token);
  res.status(204).send();
}
