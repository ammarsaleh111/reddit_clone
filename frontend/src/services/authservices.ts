
import api from "./api";
import axios from "axios";
import type {
  LoginData,
  RegisterData,
} from "../features/auth/types/auth.types";

export interface ApiUser {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  bio: string | null;
  role: "user";
  status: "active" | "suspended" | "banned";
  createdAt: string;
}

export interface ApiProfile {
  id: string;
  username: string;
  avatar: string | null;
  bio: string | null;
  createdAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  commentsCount: number;
  communitiesCount: number;
  isFollowing: boolean;
}

export interface UpdateProfileInput {
  username: string;
  bio: string;
  avatar: string | null;
}

interface AuthResponse {
  success: boolean;
  data: {
    user: ApiUser;
  };
}

interface ProfileResponse {
  success: boolean;
  data: { profile: ApiProfile };
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          error?: { message?: string };
          errors?: Array<{ message?: string }>;
        }
      | undefined;
    const validationMessage = data?.errors
      ?.map((item) => item.message)
      .filter((message): message is string => Boolean(message))
      .join(", ");

    return validationMessage || data?.error?.message || data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
}

export async function login(data: LoginData): Promise<ApiUser> {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    data
  );

  return response.data.data.user;
}

export async function register(
  data: RegisterData
): Promise<ApiUser> {
  const response = await api.post<AuthResponse>(
    "/auth/register",
    data
  );

  return response.data.data.user;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function getCurrentUser(): Promise<ApiUser> {
  const response = await api.get<AuthResponse>("/auth/me");

  return response.data.data.user;
}

export async function getProfile(username: string): Promise<ApiProfile> {
  const response = await api.get<ProfileResponse>(
    `/users/${encodeURIComponent(username)}`,
  );

  return response.data.data.profile;
}

export async function updateCurrentProfile(
  profile: UpdateProfileInput,
): Promise<ApiUser> {
  const response = await api.patch<AuthResponse>("/users/me", profile);

  return response.data.data.user;
}

export async function requestPasswordChangeCode(): Promise<void> {
  await api.post("/auth/password-change/request-otp");
}

export async function confirmPasswordChange(
  code: string,
  newPassword: string,
): Promise<void> {
  await api.post("/auth/password-change/confirm", { code, newPassword });
}
