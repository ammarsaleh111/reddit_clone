import api from "../../services/api";
import { setVote } from "../../services/voteService";
import type {
  FeedCommunity,
  FeedMode,
  FeedPost,
  FeedSort,
  VoteValue,
} from "../types/feed.types";

interface ApiUser {
  id: string;
  username: string;
  avatarUrl: string | null;
}

interface ApiCommunity {
  id: string;
  name: string;
  description?: string;
  iconUrl: string | null;
  memberCount: number;
  viewer: {
    isMember: boolean;
    isCreator: boolean;
    canModerate: boolean;
  } | null;
}

interface ApiPost {
  id: string;
  type: "text" | "link";
  title: string;
  body?: string | null;
  bodyPreview?: string | null;
  url: string | null;
  urlDomain: string | null;
  community: { id: string; name: string; iconUrl: string | null } | null;
  author: ApiUser | null;
  score: number;
  commentCount: number;
  createdAt: string;
  viewer: { vote: VoteValue; canDelete: boolean; canEdit?: boolean; canModerateComments?: boolean } | null;
}

function toFeedCommunity(community: ApiCommunity): FeedCommunity {
  return {
    _id: community.id,
    name: community.name,
    normalizedName: community.name.toLowerCase(),
    description: community.description ?? "",
    icon: community.iconUrl,
    membersCount: community.memberCount,
    isMember: community.viewer?.isMember ?? false,
    isCreator: community.viewer?.isCreator ?? false,
    canModerate: community.viewer?.canModerate ?? false,
  };
}

function toFeedPost(post: ApiPost): FeedPost {
  return {
    _id: post.id,
    author: {
      _id: post.author?.id ?? "",
      username: post.author?.username ?? "deleted",
      avatar: post.author?.avatarUrl ?? null,
    },
    community: post.community
      ? {
          _id: post.community.id,
          name: post.community.name,
          normalizedName: post.community.name.toLowerCase(),
          icon: post.community.iconUrl,
        }
      : null,
    title: post.title,
    type: post.type,
    body: post.body ?? post.bodyPreview ?? null,
    url: post.url,
    linkDomain: post.urlDomain,
    score: post.score,
    commentsCount: post.commentCount,
    userVote: post.viewer?.vote ?? 0,
    canDelete: post.viewer?.canDelete ?? false,
    canEdit: post.viewer?.canEdit ?? false,
    canModerateComments: post.viewer?.canModerateComments ?? false,
    createdAt: post.createdAt,
  };
}

export async function fetchCommunities(
  sort: "popular" | "latest" | "alphabetical" = "popular",
): Promise<FeedCommunity[]> {
  const { data } = await api.get<{ data: ApiCommunity[] }>(
    "/v1/communities",
    { params: { sort, limit: 50 } },
  );
  return data.data.map(toFeedCommunity);
}

export async function getCommunity(name: string): Promise<FeedCommunity> {
  const { data } = await api.get<{ data: ApiCommunity }>(
    `/v1/communities/${encodeURIComponent(name)}`,
  );
  return toFeedCommunity(data.data);
}

export async function createCommunity(payload: {
  name: string;
  description: string;
}): Promise<FeedCommunity> {
  const { data } = await api.post<{ data: ApiCommunity }>("/v1/communities", {
    name: payload.name.replace(/^c\//i, "").trim(),
    description: payload.description.trim(),
  });
  return toFeedCommunity(data.data);
}

export async function updateCommunity(
  name: string,
  payload: { name?: string; description?: string },
): Promise<FeedCommunity> {
  const { data } = await api.patch<{ data: ApiCommunity }>(
    `/v1/communities/${encodeURIComponent(name)}`,
    payload,
  );
  return toFeedCommunity(data.data);
}

export async function deleteCommunity(name: string): Promise<void> {
  await api.delete(`/v1/communities/${encodeURIComponent(name)}`);
}

export async function toggleCommunityMembership(
  name: string,
  join: boolean,
): Promise<void> {
  const path = `/v1/communities/${encodeURIComponent(name)}/membership`;
  if (join) {
    await api.put(path);
  } else {
    await api.delete(path);
  }
}

export interface PostPage {
  posts: FeedPost[];
  nextCursor: string | null;
}
async function fetchPostList(path: string, params: Record<string, string>, cursor?: string): Promise<PostPage> {
  const { data } = await api.get<{ data: ApiPost[]; page: { nextCursor: string | null } }>(path, {
    params: { ...params, limit: 20, cursor },
  });
  return { posts: data.data.map(toFeedPost), nextCursor: data.page.nextCursor };
}
export async function fetchFeedPosts(params: { mode: FeedMode; sort: FeedSort; community?: string; cursor?: string }): Promise<PostPage> {
  return params.community
    ? fetchPostList("/v1/communities/" + encodeURIComponent(params.community) + "/posts", { sort: params.sort }, params.cursor)
    : fetchPostList("/v1/feed", { tab: params.mode, sort: params.sort }, params.cursor);
}

export function filterFeedPosts(posts: FeedPost[], searchQuery?: string): FeedPost[] {
  const query = searchQuery?.trim().toLowerCase();
  if (!query) return posts;
  return posts.filter(
    (post) =>
      post.title.toLowerCase().includes(query) ||
      post.body?.toLowerCase().includes(query) ||
      post.url?.toLowerCase().includes(query) ||
      post.community?.name.toLowerCase().includes(query) ||
      post.author.username.toLowerCase().includes(query),
  );
}

export async function fetchCommunityPosts(
  name: string,
  sort: FeedSort = "popular",
  cursor?: string,
): Promise<PostPage> {
  return fetchPostList(
    `/v1/communities/${encodeURIComponent(name)}/posts`,
    { sort }, cursor,
  );
}

export async function fetchPost(postId: string): Promise<FeedPost> {
  const { data } = await api.get<{ data: ApiPost }>(
    `/v1/posts/${encodeURIComponent(postId)}`,
  );
  return toFeedPost(data.data);
}

export async function createPost(payload: {
  communityName?: string;
  title: string;
  type: "text" | "link";
  body?: string;
  url?: string;
}): Promise<FeedPost> {
  const path = payload.communityName
    ? `/v1/communities/${encodeURIComponent(payload.communityName)}/posts`
    : "/v1/posts";
  const { data } = await api.post<{ data: ApiPost }>(path, {
      title: payload.title,
      type: payload.type,
      body: payload.type === "text" ? payload.body : undefined,
      url: payload.type === "link" ? payload.url : undefined,
  });
  return toFeedPost(data.data);
}

export async function fetchUserPosts(username: string): Promise<FeedPost[]> {
  const { data } = await api.get<{ data: ApiPost[] }>(
    `/v1/users/${encodeURIComponent(username)}/posts`,
    { params: { sort: "latest", limit: 50 } },
  );
  return data.data.map(toFeedPost);
}

export async function deletePost(postId: string): Promise<void> {
  await api.delete(`/v1/posts/${encodeURIComponent(postId)}`);
}

export function voteOnPost(postId: string, value: VoteValue): Promise<void> {
  return setVote("post", postId, value);
}

export async function updatePost(postId: string, payload: { title: string; body?: string; url?: string }): Promise<FeedPost> {
  const { data } = await api.patch<{ data: ApiPost }>("/v1/posts/" + encodeURIComponent(postId), payload);
  return toFeedPost(data.data);
}

export async function summarizePost(postId: string): Promise<string> {
  const { data } = await api.post<{ data: { summary: string } }>("/v1/posts/" + encodeURIComponent(postId) + "/summary", {}, { timeout: 35000 });
  return data.data.summary;
}
