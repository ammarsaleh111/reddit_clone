import { createHash, randomInt } from "node:crypto";
import { AppError } from "../../lib/AppError.js";
import { isDuplicateKeyError } from "../../lib/mongoErrors.js";
import { User } from "../../models/User.js";
import { env } from "../../config/env.js";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  picture?: string;
}

function googleConfig() {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = env.GOOGLE_REDIRECT_URI?.trim();

  if (!clientId || !clientSecret || !redirectUri) {
    throw new AppError(503, "Google sign-in is not configured");
  }

  try {
    new URL(redirectUri);
  } catch {
    throw new AppError(503, "Google sign-in redirect URL is invalid");
  }

  return { clientId, clientSecret, redirectUri };
}

export function createGoogleAuthorizationUrl(
  state: string,
  codeChallenge: string,
): string {
  const config = googleConfig();
  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  }).toString();

  return url.toString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function exchangeGoogleCode(
  code: string,
  codeVerifier: string,
): Promise<GoogleUserInfo> {
  const config = googleConfig();
  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenResponse.ok) {
    throw new AppError(401, "Google sign-in could not be completed");
  }

  const tokenData: unknown = await tokenResponse.json();
  if (!isRecord(tokenData) || typeof tokenData.access_token !== "string") {
    throw new AppError(502, "Google returned an invalid token response");
  }

  const userResponse = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!userResponse.ok) {
    throw new AppError(401, "Unable to verify your Google account");
  }

  const userData: unknown = await userResponse.json();
  if (
    !isRecord(userData) ||
    typeof userData.sub !== "string" ||
    typeof userData.email !== "string" ||
    userData.email_verified !== true
  ) {
    throw new AppError(401, "A verified Google email address is required");
  }

  return {
    sub: userData.sub,
    email: userData.email.trim().toLowerCase(),
    email_verified: true,
    ...(typeof userData.picture === "string"
      ? { picture: userData.picture }
      : {}),
  };
}

async function createUniqueUsername(email: string): Promise<string> {
  const localPart = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 24);
  const base = localPart.length >= 3 ? localPart : `user_${localPart}`;

  let username = base.slice(0, 30);
  while (await User.exists({ username })) {
    const suffix = randomInt(1000, 10000).toString();
    username = `${base.slice(0, 25)}_${suffix}`;
  }

  return username;
}

export async function findOrCreateGoogleUser(identity: GoogleUserInfo) {
  const byGoogleId = await User.findOne({ googleId: identity.sub });
  if (byGoogleId) return byGoogleId;

  const email = identity.email.toLowerCase();
  const existingUser = await User.findOne({ email }).select("+googleId");
  if (existingUser) {
    if (existingUser.googleId && existingUser.googleId !== identity.sub) {
      throw new AppError(409, "This email is linked to another Google account");
    }

    existingUser.googleId = identity.sub;
    if (!existingUser.avatar && identity.picture) {
      existingUser.avatar = identity.picture;
    }
    await existingUser.save();
    return existingUser;
  }

  try {
    return await User.create({
      username: await createUniqueUsername(email),
      email,
      googleId: identity.sub,
      avatar: identity.picture ?? null,
      role: "user",
      status: "active",
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const concurrentUser = await User.findOne({ googleId: identity.sub });
      if (concurrentUser) return concurrentUser;
    }
    throw error;
  }
}

export function createGoogleCodeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}
