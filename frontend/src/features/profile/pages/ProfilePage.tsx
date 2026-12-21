import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Calendar,
  Compass,
  Edit3,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Share2,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { PostCard } from "../../../feed/components/PostCard";
import {
  deletePost,
  fetchUserPosts,
  voteOnPost,
} from "../../../feed/services/feedService";
import type { FeedPost, VoteValue } from "../../../feed/types/feed.types";
import {
  summarizeMyPosts,
  type UserPostSummary,
} from "../services/postSummaryService";
import {
  fetchProfileComments,
  fetchProfileCommunities,
  setProfileFollowing,
} from "../services/profileActivityService";
import type {
  ProfileComment,
  ProfileCommunity,
} from "../types/profile.types";
import {
  getApiErrorMessage,
  getProfile,
  type ApiProfile,
} from "../../../services/authservices";

type ActiveTab = "posts" | "comments" | "communities";

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ActiveTab>("posts");
  const [copiedLink, setCopiedLink] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profilePosts, setProfilePosts] = useState<FeedPost[]>([]);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [profileComments, setProfileComments] = useState<ProfileComment[]>([]);
  const [profileCommunities, setProfileCommunities] = useState<ProfileCommunity[]>([]);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);
  const [summary, setSummary] = useState<UserPostSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isUpdatingFollow, setIsUpdatingFollow] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const profileUsername = username ?? user?.username;

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setIsLoadingProfile(true);
      setProfileError(null);
      setProfilePosts([]);
      setPostsError(null);
      setProfileComments([]);
      setProfileCommunities([]);
      setActivityError(null);
      setSummary(null);
      setSummaryError(null);
      try {
        const data = await getProfile(profileUsername ?? "");
        if (active) setProfile(data);
        try {
          const posts = await fetchUserPosts(profileUsername ?? "");
          if (active) setProfilePosts(posts);
        } catch (error) {
          if (active) {
            setPostsError(getApiErrorMessage(error, "Unable to load profile posts."));
          }
        }
      } catch (error) {
        if (active) {
          setProfile(null);
          setProfileError(getApiErrorMessage(error, "Unable to load this profile."));
        }
      } finally {
        if (active) setIsLoadingProfile(false);
      }
    }

    if (profileUsername) {
      void loadProfile();
    } else {
      setIsLoadingProfile(false);
      setProfile(null);
      setProfileError("Sign in to view your profile.");
    }

    return () => {
      active = false;
    };
  }, [profileUsername]);

  useEffect(() => {
    let active = true;

    async function loadActivity() {
      if (activeTab === "posts" || !profileUsername) return;

      setIsLoadingActivity(true);
      setActivityError(null);
      try {
        if (activeTab === "comments") {
          const result = await fetchProfileComments(profileUsername);
          if (active) setProfileComments(result.comments);
        } else {
          const result = await fetchProfileCommunities(profileUsername);
          if (active) setProfileCommunities(result.communities);
        }
      } catch (error) {
        if (active) {
          setActivityError(
            getApiErrorMessage(error, `Unable to load profile ${activeTab}.`),
          );
        }
      } finally {
        if (active) setIsLoadingActivity(false);
      }
    }

    void loadActivity();
    return () => {
      active = false;
    };
  }, [activeTab, profileUsername]);

  if (isLoading || isLoadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] text-[#F3F4F8]">
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] px-4 text-[#F3F4F8]">
        <div className="w-full max-w-md rounded-2xl border border-[#252B38] bg-[#151923] p-8 text-center">
          <h1 className="text-xl font-semibold">Profile unavailable</h1>
          <p className="mt-2 text-sm text-[#A0A6B5]">
            {profileError}
          </p>
          <Link
            to={isAuthenticated ? "/profile" : "/login"}
            className="mt-6 inline-block rounded-lg bg-[#8B7CFF] px-5 py-2.5 text-sm font-semibold text-[#151923]"
          >
            {isAuthenticated ? "View My Profile" : "Sign In"}
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
  const isOwnProfile =
    Boolean(user) && user?.username.toLowerCase() === profile.username.toLowerCase();

  async function handleCopyProfileLink() {
    await navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(getApiErrorMessage(error, "Unable to sign out. Please try again."));
    }
  }

  async function handleDeletePost(postId: string) {
    try {
      await deletePost(postId);
      setProfilePosts((current) =>
        current.filter((post) => post._id !== postId),
      );
    } catch (error) {
      setPostsError(getApiErrorMessage(error, "Unable to remove post."));
    }
  }

  async function handleVote(postId: string, value: VoteValue) {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const previous = profilePosts.find((post) => post._id === postId);
    if (!previous) return;
    setProfilePosts((current) =>
      current.map((post) =>
        post._id === postId
          ? {
              ...post,
              score: post.score + value - post.userVote,
              userVote: value,
            }
          : post,
      ),
    );
    try {
      await voteOnPost(postId, value);
    } catch (error) {
      setProfilePosts((current) =>
        current.map((post) =>
          post._id === postId
            ? { ...post, score: previous.score, userVote: previous.userVote }
            : post,
        ),
      );
      setPostsError(getApiErrorMessage(error, "Unable to update vote."));
    }
  }

  async function handleSummarizePosts() {
    setIsSummarizing(true);
    setSummaryError(null);
    try {
      setSummary(await summarizeMyPosts());
    } catch (error) {
      setSummaryError(
        getApiErrorMessage(error, "Unable to summarize your posts."),
      );
    } finally {
      setIsSummarizing(false);
    }
  }

  async function handleToggleFollow() {
    if (!profile) return;
    setIsUpdatingFollow(true);
    setFollowError(null);
    try {
      const result = await setProfileFollowing(
        profile.username,
        !profile.isFollowing,
      );
      setProfile((current) =>
        current
          ? {
              ...current,
              isFollowing: result.isFollowing,
              followersCount: result.followersCount,
            }
          : current,
      );
    } catch (error) {
      setFollowError(getApiErrorMessage(error, "Unable to update follow status."));
    } finally {
      setIsUpdatingFollow(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F3F4F8] antialiased">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#252B38] bg-[#10131B]/90 px-4 backdrop-blur-xl lg:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#292444] font-mono text-xs font-bold text-[#8B7CFF]">
            C
          </span>
          <span className="text-sm font-bold tracking-tight">Clauddit</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            to="/search"
            className="flex items-center gap-1.5 rounded-lg border border-[#252B38] bg-[#151923] px-3 py-1.5 text-xs text-[#A0A6B5]"
          >
            <Search size={14} />
            <span className="hidden sm:inline">Search</span>
          </Link>
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-[#252B38] bg-[#151923] px-3 py-1.5 text-xs text-[#A0A6B5] hover:border-[#F16B75]/50 hover:text-[#F16B75]"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </header>
      {logoutError && (
        <p role="alert" className="mx-auto max-w-[1440px] px-4 pt-4 text-xs text-[#F16B75] lg:px-8">
          {logoutError}
        </p>
      )}

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 flex-col justify-between border-r border-[#252B38] bg-[#10131B] p-4 lg:flex">
          <nav className="space-y-1">
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-[#A0A6B5] hover:bg-[#151923] hover:text-[#F3F4F8]"
            >
              <Compass size={15} /> Back to Feed
            </Link>
            
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-lg bg-[#292444] px-3 py-2 text-xs font-semibold"
            >
              <LayoutGrid size={15} className="text-[#8B7CFF]" /> Profile
            </Link>
          </nav>
          {isOwnProfile && (
            <div className="space-y-2 border-t border-[#252B38] pt-3">
              <Link
                to="/settings"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-[#A0A6B5] hover:bg-[#151923]"
              >
                <Settings size={15} /> Settings
              </Link>
            </div>
          )}
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">
          <section className="rounded-2xl border border-[#252B38] bg-[#151923] p-6">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
              <div className="flex gap-4">
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt={profile.username}
                    className="h-20 w-20 rounded-full border-2 border-[#8B7CFF]/50 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#8B7CFF]/50 bg-[#1B2030] text-2xl font-bold uppercase text-[#8B7CFF]">
                    {profile.username.slice(0, 2)}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-bold">{profile.username}</h1>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#737B8D]">
                    <span className="font-mono text-[#A0A6B5]">@{profile.username}</span>
                    <span>•</span>
                    <Calendar size={12} />
                    Joined {formattedDate}
                  </div>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A0A6B5]">
                    {profile.bio || "No bio has been added yet."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isOwnProfile && (
                  <Link
                    to="/settings/profile"
                    className="flex items-center gap-1.5 rounded-lg border border-[#252B38] bg-[#1B2030] px-3.5 py-2 text-xs font-semibold hover:border-[#8B7CFF]"
                  >
                    <Edit3 size={14} className="text-[#8B7CFF]" /> Edit Profile
                  </Link>
                )}
                {isAuthenticated && !isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => void handleToggleFollow()}
                    disabled={isUpdatingFollow}
                    className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] disabled:opacity-60"
                  >
                    {isUpdatingFollow
                      ? "Saving..."
                      : profile.isFollowing
                        ? "Following"
                        : "Follow"}
                  </button>
                )}
                {isAuthenticated && <Link to={isOwnProfile ? "/chat" : "/chat/" + encodeURIComponent(profile.username)} className="rounded-lg border border-[#353C50] px-4 py-2 text-xs font-semibold hover:border-[#8B7CFF]">{isOwnProfile ? "Messages" : "Chat"}</Link>}
                <button
                  type="button"
                  onClick={handleCopyProfileLink}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#252B38] bg-[#1B2030] text-[#A0A6B5]"
                  title="Copy profile link"
                >
                  <Share2 size={14} />
                </button>
              </div>
            </div>
            {copiedLink && (
              <p className="mt-2 text-right font-mono text-[11px] text-[#35C98A]">
                Profile link copied
              </p>
            )}
            {followError && (
              <p role="alert" className="mt-3 text-right text-xs text-[#F16B75]">
                {followError}
              </p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-[#252B38] bg-[#10131B] p-4 sm:grid-cols-3 lg:grid-cols-5">
              <button
                type="button"
                onClick={() => setActiveTab("posts")}
                className="text-left"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737B8D]">
                  Total Posts
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#F3F4F8]">
                  {profile.postsCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("comments")}
                className="text-left"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737B8D]">
                  Total Comments
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#F3F4F8]">
                  {profile.commentsCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("communities")}
                className="text-left"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737B8D]">
                  Joined Communities
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#F3F4F8]">
                  {profile.communitiesCount}
                </span>
              </button>
              <Link
                to={`/u/${encodeURIComponent(profile.username)}/followers`}
                className="text-left"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737B8D]">
                  Followers
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#F3F4F8]">
                  {profile.followersCount}
                </span>
              </Link>
              <Link
                to={`/u/${encodeURIComponent(profile.username)}/following`}
                className="text-left"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737B8D]">
                  Following
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#F3F4F8]">
                  {profile.followingCount}
                </span>
              </Link>
            </div>
          </section>

          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {(["posts", "comments", "communities"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                  activeTab === tab
                    ? "bg-[#292444] text-[#8B7CFF]"
                    : "text-[#A0A6B5] hover:bg-[#151923]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "posts" && (
            <section className="mt-5 grid gap-4">
              {isOwnProfile && (
                <div className="rounded-xl border border-[#393252] bg-[#171523] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 font-semibold text-white">
                        <Sparkles size={16} className="text-[#A99BFF]" />
                        AI post summary
                      </h2>
                      <p className="mt-1 max-w-2xl text-xs text-[#9AA3B2]">
                        When requested, up to 30 recent post titles, text, and
                        link domains are sent to Google Gemini. Google may use
                        prompts and responses from free-tier AI Studio projects
                        to improve its products. Avoid summarizing sensitive
                        posts. Summaries are not saved here.{" "}
                        <a
                          href="https://aistudio.google.com/docs/terms"
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          Google API terms
                        </a>
                        .
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSummarizePosts()}
                      disabled={isSummarizing || profilePosts.length === 0}
                      className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-sm font-semibold text-[#0B0D12] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSummarizing
                        ? "Summarizing..."
                        : summary
                          ? "Refresh summary"
                          : "Summarize my posts"}
                    </button>
                  </div>
                  {summaryError && (
                    <p role="alert" className="mt-3 text-sm text-rose-300">
                      {summaryError}
                    </p>
                  )}
                  {summary && (
                    <div className="mt-4 border-t border-[#393252] pt-4">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#D4D8E1]">
                        {summary.summary}
                      </p>
                      {summary.themes.length > 0 && (
                        <div className="mt-4">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#9AA3B2]">
                            Recurring themes
                          </h3>
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {summary.themes.map((theme) => (
                              <li
                                key={theme}
                                className="rounded-full bg-[#292444] px-3 py-1 text-xs text-[#C6BEFF]"
                              >
                                {theme}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {summary.highlights.length > 0 && (
                        <div className="mt-4">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#9AA3B2]">
                            Highlights
                          </h3>
                          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#C3C9D4]">
                            {summary.highlights.map((highlight) => (
                              <li key={highlight}>{highlight}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <p className="mt-4 text-[11px] text-[#737B8D]">
                        Based on {summary.postsConsidered} recent posts ·{" "}
                        {new Date(summary.generatedAt).toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              )}
              {postsError && (
                <p role="alert" className="text-sm text-rose-300">
                  {postsError}
                </p>
              )}
              {profilePosts.length === 0 ? (
                <div className="rounded-xl border border-[#252B38] bg-[#151923] p-8 text-center">
                  <p className="text-sm font-semibold text-[#F3F4F8]">
                    No posts yet
                  </p>
                </div>
              ) : (
                profilePosts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    isJoined={false}
                    showJoin={false}
                    onVote={handleVote}
                    onToggleJoin={() => undefined}
                    onSelectCommunity={(communityName) =>
                      navigate(`/c/${encodeURIComponent(communityName)}`)
                    }
                    onDeletePost={handleDeletePost}
                  />
                ))
              )}
            </section>
          )}

          {activeTab !== "posts" && (
            <section className="mt-5 grid gap-3">
              {activityError && (
                <p role="alert" className="text-sm text-rose-300">
                  {activityError}
                </p>
              )}
              {isLoadingActivity ? (
                <div className="rounded-xl border border-[#252B38] bg-[#151923] p-8 text-center text-sm text-[#A0A6B5]">
                  Loading {activeTab}...
                </div>
              ) : activityError ? null : activeTab === "comments" ? (
                profileComments.length === 0 ? (
                  <div className="rounded-xl border border-[#252B38] bg-[#151923] p-8 text-center text-sm text-[#A0A6B5]">
                    No comments yet.
                  </div>
                ) : (
                  profileComments.map((comment) => (
                    <Link
                      key={comment.id}
                      to={`/posts/${encodeURIComponent(comment.postId)}`}
                      className="rounded-xl border border-[#252B38] bg-[#151923] p-5 hover:border-[#8B7CFF]/60"
                    >
                      <p className="text-xs text-[#9AA3B2]">
                        Commented on{" "}
                        <span className="font-semibold text-[#F3F4F8]">
                          {comment.postTitle}
                        </span>
                        {comment.communityName
                          ? ` in c/${comment.communityName}`
                          : ""}
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-[#C3C9D4]">
                        {comment.content}
                      </p>
                      <time className="mt-3 block text-[11px] text-[#737B8D]">
                        {new Date(comment.createdAt).toLocaleString()}
                      </time>
                    </Link>
                  ))
                )
              ) : profileCommunities.length === 0 ? (
                <div className="rounded-xl border border-[#252B38] bg-[#151923] p-8 text-center text-sm text-[#A0A6B5]">
                  No joined communities yet.
                </div>
              ) : (
                profileCommunities.map((community) => (
                  <Link
                    key={community.id}
                    to={`/c/${encodeURIComponent(community.name)}`}
                    className="flex items-center gap-4 rounded-xl border border-[#252B38] bg-[#151923] p-5 hover:border-[#8B7CFF]/60"
                  >
                    {community.iconUrl ? (
                      <img
                        src={community.iconUrl}
                        alt=""
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#292444] font-bold text-[#A99BFF]">
                        {community.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold text-[#F3F4F8]">
                        c/{community.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-[#9AA3B2]">
                        {community.description || "No description"}
                      </p>
                      <p className="mt-2 text-[11px] text-[#737B8D]">
                        {community.memberCount} members · Joined{" "}
                        {new Date(community.joinedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
