import api from "../../../services/api";
import type {
  ProfileComment,
  ProfileCommunity,
  ProfileConnection,
} from "../types/profile.types";

interface ListResponse<T> {
  success: boolean;
  data: {
    comments?: T;
    communities?: T;
    users?: T;
    total: number;
  };
}

interface FollowResponse {
  success: boolean;
  data: {
    isFollowing: boolean;
    followersCount: number;
  };
}

export async function fetchProfileComments(
  username: string,
): Promise<{ comments: ProfileComment[]; total: number }> {
  const { data } = await api.get<ListResponse<ProfileComment[]>>(
    `/users/${encodeURIComponent(username)}/comments`,
  );
  return {
    comments: data.data.comments ?? [],
    total: data.data.total,
  };
}

export async function fetchProfileCommunities(
  username: string,
): Promise<{ communities: ProfileCommunity[]; total: number }> {
  const { data } = await api.get<ListResponse<ProfileCommunity[]>>(
    `/users/${encodeURIComponent(username)}/communities`,
  );
  return {
    communities: data.data.communities ?? [],
    total: data.data.total,
  };
}

export async function fetchProfileConnections(
  username: string,
  relationship: "followers" | "following",
): Promise<{ users: ProfileConnection[]; total: number }> {
  const { data } = await api.get<ListResponse<ProfileConnection[]>>(
    `/users/${encodeURIComponent(username)}/${relationship}`,
  );
  return {
    users: data.data.users ?? [],
    total: data.data.total,
  };
}

export async function setProfileFollowing(
  username: string,
  shouldFollow: boolean,
): Promise<FollowResponse["data"]> {
  const path = `/users/${encodeURIComponent(username)}/follow`;
  const { data } = shouldFollow
    ? await api.post<FollowResponse>(path)
    : await api.delete<FollowResponse>(path);
  return data.data;
}
