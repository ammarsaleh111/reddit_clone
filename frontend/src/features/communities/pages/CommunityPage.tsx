import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { getApiErrorMessage } from "../../../services/authservices";
import { PostCard } from "../../../feed/components/PostCard";
import type {
  FeedCommunity,
  FeedPost,
  FeedSort,
  VoteValue,
} from "../../../feed/types/feed.types";
import {
  deleteCommunity,
  deletePost,
  fetchCommunityPosts,
  getCommunity,
  toggleCommunityMembership,
  updateCommunity,
  voteOnPost,
} from "../../../feed/services/feedService";

export default function CommunityPage() {
  const { name = "" } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [community, setCommunity] = useState<FeedCommunity | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const pageGeneration = useRef(0);
  const morePending = useRef(false);
  const [sort, setSort] = useState<FeedSort>("popular");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  useEffect(() => {
    let active = true;
    pageGeneration.current++;
    morePending.current = false;
    setLoadingMore(false);
    setNextCursor(null);
    setPosts([]);
    setLoading(true);
    setError(null);
    Promise.all([getCommunity(name), fetchCommunityPosts(name, sort)])
      .then(([details, communityPosts]) => {
        if (!active) return;
        setCommunity(details);
        setPosts(communityPosts.posts);
        setNextCursor(communityPosts.nextCursor);
        setEditName(details.name);
        setEditDescription(details.description ?? "");
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Unable to load community."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [name, sort]);

  async function loadMore() {
    if (!nextCursor || morePending.current) return;
    const generation = pageGeneration.current;
    morePending.current = true;
    setLoadingMore(true);
    try {
      const result = await fetchCommunityPosts(name, sort, nextCursor);
      if (generation !== pageGeneration.current) return;
      setPosts(current => [...current, ...result.posts.filter(post => !current.some(existing => existing._id === post._id))]);
      setNextCursor(result.nextCursor);
    } catch (err) {
      if (generation === pageGeneration.current) setError(getApiErrorMessage(err, "Unable to load more posts."));
    } finally {
      if (generation === pageGeneration.current) {
        morePending.current = false;
        setLoadingMore(false);
      }
    }
  }

  async function handleToggleJoin() {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (!community) return;

    const join = !community.isMember;
    setCommunity((current) =>
      current ? { ...current, isMember: join } : current,
    );
    try {
      await toggleCommunityMembership(community.name, join);
      const refreshed = await getCommunity(community.name);
      setCommunity(refreshed);
    } catch (err) {
      setCommunity((current) =>
        current ? { ...current, isMember: !join } : current,
      );
      setError(getApiErrorMessage(err, "Unable to update membership."));
    }
  }

  async function handleVote(postId: string, value: VoteValue) {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const previous = posts.find((post) => post._id === postId);
    if (!previous) return;
    setPosts((current) =>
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
    } catch (err) {
      setPosts((current) =>
        current.map((post) =>
          post._id === postId
            ? { ...post, score: previous.score, userVote: previous.userVote }
            : post,
        ),
      );
      setError(getApiErrorMessage(err, "Unable to update vote."));
    }
  }

  async function handleDeletePost(postId: string) {
    try {
      await deletePost(postId);
      setPosts((current) => current.filter((post) => post._id !== postId));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove post."));
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!community) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateCommunity(community.name, {
        name: editName,
        description: editDescription,
      });
      setCommunity(updated);
      navigate(`/c/${encodeURIComponent(updated.name)}`, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update community."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!community || !window.confirm(`Delete c/${community.name} and all its posts?`)) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await deleteCommunity(community.name);
      navigate("/communities");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete community."));
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B0D12] px-4 py-8 text-[#E6E8EE] sm:px-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <Link to="/communities" className="text-sm text-[#A7B0C0] hover:text-white">
          ← All communities
        </Link>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 p-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center text-sm text-[#9AA3B2]">
            Loading community...
          </p>
        ) : !community ? (
          <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-8 text-center">
            Community not found.
          </p>
        ) : (
          <>
            <header className="rounded-xl border border-[#252B3A] bg-[#151923] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-white">
                    c/{community.name}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm text-[#A7B0C0]">
                    {community.description}
                  </p>
                  <p className="mt-4 text-xs text-[#8B7CFF]">
                    {(community.membersCount ?? 0).toLocaleString()} members
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleToggleJoin}
                    disabled={community.isCreator}
                    className="rounded-lg border border-[#353C50] px-4 py-2 text-sm font-medium hover:border-[#8B7CFF]"
                  >
                    {community.isCreator
                      ? "Community creator"
                      : community.isMember
                        ? "Leave community"
                        : "Join community"}
                  </button>
                  <Link
                    to={`/submit?community=${encodeURIComponent(community.normalizedName)}`}
                    className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-sm font-semibold text-[#0B0D12]"
                  >
                    Create post
                  </Link>
                </div>
              </div>
            </header>

            {community.canModerate && (
              <form
                onSubmit={handleSave}
                className="grid gap-3 rounded-xl border border-[#252B3A] bg-[#151923] p-5"
              >
                <h2 className="font-semibold text-white">Manage community</h2>
                <input
                  aria-label="Community name"
                  required
                  minLength={3}
                  maxLength={21}
                  pattern="[A-Za-z0-9_]+"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  className="rounded-lg border border-[#30384A] bg-[#10131B] px-3 py-2 text-sm text-white"
                />
                <textarea
                  aria-label="Community description"
                  required
                  maxLength={500}
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  className="rounded-lg border border-[#30384A] bg-[#10131B] px-3 py-2 text-sm text-white"
                />
                <div className="flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="rounded-lg border border-rose-500/50 px-4 py-2 text-sm text-rose-300 disabled:opacity-50"
                  >
                    Delete community
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-sm font-semibold text-[#0B0D12] disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Posts</h2>
                <select
                  aria-label="Sort posts"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as FeedSort)}
                  className="rounded-lg border border-[#30384A] bg-[#151923] px-3 py-2 text-sm text-white"
                >
                  <option value="popular">Popular</option>
                  <option value="latest">Latest</option>
                  <option value="oldest">Oldest</option>
                </select>
              </div>
              {posts.length === 0 ? (
                <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-8 text-center text-sm text-[#9AA3B2]">
                  No posts in this community yet.
                </p>
              ) : (
                posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    isJoined={Boolean(community.isMember)}
                    onVote={handleVote}
                    onToggleJoin={() => void handleToggleJoin()}
                    onSelectCommunity={() => undefined}
                    onDeletePost={handleDeletePost}
                  />
                ))
              )}
      {nextCursor && <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className="rounded-lg border border-[#353C50] px-4 py-3 text-sm text-white disabled:opacity-50">{loadingMore ? "Loading..." : "Load more posts"}</button>}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
