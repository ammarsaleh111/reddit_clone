import type { VoteValue } from "../../services/voteService";

export type FeedMode = "for-you" | "following";
export type FeedSort = "popular" | "latest" | "oldest";
export type { VoteValue };

export interface FeedAuthor {
  _id: string;
  username: string;
  avatar: string | null;
}

export interface FeedCommunity {
  _id: string;
  name: string;
  normalizedName: string;
  description?: string;
  icon: string | null;
  membersCount?: number;
  unreadCount?: number;
  isMember?: boolean;
  isCreator?: boolean;
  canModerate?: boolean;
}

export interface FeedPost {
  _id: string;
  author: FeedAuthor;
  community: FeedCommunity | null;
  title: string;
  tag?: string;
  type: "text" | "link";
  body: string | null;
  url: string | null;
  linkDomain?: string | null;
  score: number;
  commentsCount: number;
  userVote: VoteValue;
  canDelete?: boolean;
  canEdit?: boolean;
  canModerateComments?: boolean;
  isSaved?: boolean;
  createdAt: string;
}

export interface FeedComment {
  _id: string;
  post: string;
  parent: string | null;
  author: {
    _id: string;
    username: string;
    avatar: string | null;
  };
  content: string;
  createdAt: string;
}