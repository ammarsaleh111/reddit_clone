import { Types } from "mongoose";
import { AppError } from "../../lib/AppError.js";
import { isDuplicateKeyError } from "../../lib/mongoErrors.js";
import { Comment } from "../../models/Comment.js";
import { Community } from "../../models/Community.js";
import { CommunityMember } from "../../models/CommunityMember.js";
import { Post } from "../../models/Post.js";
import { User } from "../../models/User.js";
import { UserFollow } from "../../models/UserFollow.js";

const PROFILE_LIST_LIMIT = 50;

interface ProfileUser {
  _id: Types.ObjectId;
  username: string;
  avatar: string | null;
  bio: string;
  createdAt: Date;
}

export interface ProfileCommentDto {
  id: string;
  content: string;
  postId: string;
  postTitle: string;
  communityName: string | null;
  createdAt: string;
}

export interface ProfileCommunityDto {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  memberCount: number;
  joinedAt: string;
}

export interface ProfileConnectionDto {
  id: string;
  username: string;
  avatar: string | null;
}

async function findActiveProfile(username: string): Promise<ProfileUser> {
  const user = await User.findOne({
    username: username.trim().toLowerCase(),
    status: "active",
  })
    .select("_id username avatar bio createdAt")
    .lean<ProfileUser>();

  if (!user) {
    throw new AppError(404, "Profile not found");
  }

  return user;
}

async function countLiveProfileComments(userId: Types.ObjectId): Promise<number> {
  const [result] = await Comment.aggregate<{ total: number }>([
    { $match: { author: userId, deletedAt: null } },
    {
      $lookup: {
        from: Post.collection.name,
        localField: "post",
        foreignField: "_id",
        pipeline: [{ $match: { deletedAt: null } }, { $project: { _id: 1 } }],
        as: "livePost",
      },
    },
    { $match: { "livePost.0": { $exists: true } } },
    { $count: "total" },
  ]);
  return result?.total ?? 0;
}

export async function getPublicProfile(
  username: string,
  viewerId?: string,
) {
  const user = await findActiveProfile(username);
  const viewerFollowsProfile =
    viewerId && viewerId !== user._id.toString()
      ? UserFollow.exists({ follower: viewerId, following: user._id })
      : Promise.resolve(null);

  const [
    followersCount,
    followingCount,
    postsCount,
    commentsCount,
    communitiesCount,
    isFollowing,
  ] = await Promise.all([
    UserFollow.countDocuments({ following: user._id }),
    UserFollow.countDocuments({ follower: user._id }),
    Post.countDocuments({ author: user._id, deletedAt: null }),
    countLiveProfileComments(user._id),
    CommunityMember.countDocuments({ user: user._id }),
    viewerFollowsProfile,
  ]);

  return {
    id: user._id.toString(),
    username: user.username,
    avatar: user.avatar ?? null,
    bio: user.bio ?? null,
    createdAt: user.createdAt.toISOString(),
    followersCount,
    followingCount,
    postsCount,
    commentsCount,
    communitiesCount,
    isFollowing: Boolean(isFollowing),
  };
}

export async function listProfileComments(username: string) {
  const user = await findActiveProfile(username);
  const comments = await Comment.aggregate<{
    _id: Types.ObjectId;
    content: string;
    postId: Types.ObjectId;
    postTitle: string;
    communityName: string | null;
    createdAt: Date;
  }>([
    { $match: { author: user._id, deletedAt: null } },
    {
      $lookup: {
        from: Post.collection.name,
        localField: "post",
        foreignField: "_id",
        pipeline: [
          { $match: { deletedAt: null } },
          { $project: { _id: 1, title: 1, community: 1 } },
        ],
        as: "post",
      },
    },
    { $unwind: "$post" },
    {
      $lookup: {
        from: Community.collection.name,
        localField: "post.community",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "community",
      },
    },
    {
      $addFields: {
        communityName: {
          $ifNull: [{ $arrayElemAt: ["$community.name", 0] }, null],
        },
      },
    },
    { $sort: { createdAt: -1, _id: -1 } },
    { $limit: PROFILE_LIST_LIMIT },
    {
      $project: {
        _id: 1,
        content: 1,
        postId: "$post._id",
        postTitle: "$post.title",
        communityName: 1,
        createdAt: 1,
      },
    },
  ]);

  return {
    comments: comments.map((comment) => ({
      id: comment._id.toString(),
      content: comment.content,
      postId: comment.postId.toString(),
      postTitle: comment.postTitle,
      communityName: comment.communityName,
      createdAt: comment.createdAt.toISOString(),
    })),
    total: await countLiveProfileComments(user._id),
  };
}

export async function listProfileCommunities(username: string) {
  const user = await findActiveProfile(username);
  const memberships = await CommunityMember.find({ user: user._id })
    .select("community joinedAt")
    .sort({ joinedAt: -1, _id: -1 })
    .limit(PROFILE_LIST_LIMIT)
    .lean();

  const communityIds = memberships.map((membership) => membership.community);
  const [communities, memberTotals] = await Promise.all([
    Community.find({ _id: { $in: communityIds } })
      .select("name description icon")
      .lean(),
    CommunityMember.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { community: { $in: communityIds } } },
      { $group: { _id: "$community", count: { $sum: 1 } } },
    ]),
  ]);
  const communitiesById = new Map(
    communities.map((community) => [community._id.toString(), community]),
  );
  const memberCounts = new Map(
    memberTotals.map((row) => [row._id.toString(), row.count]),
  );
  const profileCommunities = memberships.flatMap((membership) => {
    const community = communitiesById.get(membership.community.toString());
    if (!community) return [];

    return [
      {
        id: community._id.toString(),
        name: community.name,
        description: community.description ?? "",
        iconUrl: community.icon ?? null,
        memberCount: memberCounts.get(community._id.toString()) ?? 0,
        joinedAt: membership.joinedAt.toISOString(),
      },
    ];
  });

  return {
    communities: profileCommunities,
    total: await CommunityMember.countDocuments({ user: user._id }),
  };
}

export async function listProfileConnections(
  username: string,
  relationship: "followers" | "following",
) {
  const user = await findActiveProfile(username);
  const filter =
    relationship === "followers"
      ? { following: user._id }
      : { follower: user._id };
  const rows = await UserFollow.find(filter)
    .select("follower following")
    .sort({ createdAt: -1, _id: -1 })
    .limit(PROFILE_LIST_LIMIT)
    .lean();
  const accountIds = rows.map((row) =>
    relationship === "followers" ? row.follower : row.following,
  );
  const accounts = await User.find({
    _id: { $in: accountIds },
    status: "active",
  })
    .select("username avatar")
    .lean();
  const accountsById = new Map(
    accounts.map((account) => [account._id.toString(), account]),
  );
  const users = accountIds.flatMap((accountId) => {
    const account = accountsById.get(accountId.toString());
    return account
      ? [
          {
            id: account._id.toString(),
            username: account.username,
            avatar: account.avatar,
          },
        ]
      : [];
  });

  return {
    users,
    total: await UserFollow.countDocuments(filter),
  };
}

export async function followProfile(username: string, followerId: string) {
  const profile = await findActiveProfile(username);
  if (profile._id.toString() === followerId) {
    throw new AppError(400, "You cannot follow your own profile.", "SELF_FOLLOW");
  }

  try {
    await UserFollow.updateOne(
      { follower: followerId, following: profile._id },
      {
        $setOnInsert: {
          follower: followerId,
          following: profile._id,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }

  return {
    isFollowing: true,
    followersCount: await UserFollow.countDocuments({
      following: profile._id,
    }),
  };
}

export async function unfollowProfile(username: string, followerId: string) {
  const profile = await findActiveProfile(username);
  await UserFollow.deleteOne({ follower: followerId, following: profile._id });

  return {
    isFollowing: false,
    followersCount: await UserFollow.countDocuments({
      following: profile._id,
    }),
  };
}
