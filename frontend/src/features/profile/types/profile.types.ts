export interface UserProfile {
  id: string;
  username: string;
  avatar: string | null;
  bio: string | null;
  role: "USER";
  createdAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  commentsCount: number;
  communitiesCount: number;
  isFollowing?: boolean;
}

export interface ProfilePost {
  id: string;
  title: string;
  body: string;
  communityName: string;
  votesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface ProfileComment {
  id: string;
  content: string;
  postId: string;
  postTitle: string;
  communityName: string | null;
  createdAt: string;
}

export interface ProfileCommunity {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  memberCount: number;
  joinedAt: string;
}

export interface ProfileConnection {
  id: string;
  username: string;
  avatar: string | null;
}
