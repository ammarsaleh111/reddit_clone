import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../services/authservices";
import { setVote } from "../../services/voteService";
import { Feed } from "../components/Feed";
import {
  fetchCommunities,
  fetchFeedPosts,
  filterFeedPosts,
  deletePost,
  toggleCommunityMembership,
} from "../services/feedService";
import type {
  FeedCommunity,
  FeedMode,
  FeedPost,
  FeedSort,
  VoteValue,
} from "../types/feed.types";

const MODE_COPY: Record<FeedMode, { title: string; subtitle: string }> = {
  "for-you": {
    title: "For You",
    subtitle: "Posts from every community, whether or not you have joined.",
  },
  following: {
    title: "Following",
    subtitle: "Recent posts from communities you have joined.",
  },
};

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const pendingVotes = useRef(new Set<string>());
  const [communities, setCommunities] = useState<FeedCommunity[]>([]);
  const [joinedIds, setJoinedIds] = useState<Record<string, boolean>>({});
  const [activeMode, setActiveMode] = useState<FeedMode>("for-you");
  const [sort, setSort] = useState<FeedSort>("popular");
  const [selectedCommunity, setSelectedCommunity] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCommunities()
      .then((items) => {
        if (!active) return;
        setCommunities(items);
        setJoinedIds(
          Object.fromEntries(
            items.filter((community) => community.isMember).map((community) => [
              community._id,
              true,
            ]),
          ),
        );
      })
      .catch((err) => {
        if (active) {
          setActionError(getApiErrorMessage(err, "Unable to load communities."));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    fetchFeedPosts({
      mode: activeMode,
      sort,
      community: selectedCommunity ?? undefined,
    })
      .then((result) => {
        if (!active) return;
        setPosts(result);
        setApiUnavailable(false);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(getApiErrorMessage(err, "Unable to load feed."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeMode, sort, selectedCommunity]);

  async function handleVote(postId: string, nextVote: VoteValue) {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const previous = posts.find((post) => post._id === postId);
    if (!previous || previous.userVote === nextVote || pendingVotes.current.has(postId)) return;

    setActionError(null);
    const optimisticScore = previous.score + nextVote - previous.userVote;
    pendingVotes.current.add(postId);
    setPosts((current) =>
      current.map((post) => {
        if (post._id !== postId) return post;
        return { ...post, score: optimisticScore, userVote: nextVote };
      })
    );

    try {
      await setVote("post", postId, nextVote);
    } catch (err) {
      setPosts((current) => current.map((post) =>
        post._id === postId && post.userVote === nextVote && post.score === optimisticScore
          ? { ...post, score: previous.score, userVote: previous.userVote }
          : post
      ));
      setActionError(getApiErrorMessage(err, "Failed to update vote."));
    } finally {
      pendingVotes.current.delete(postId);
    }
  }

  async function handleToggleJoin(communityId: string) {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const community = communities.find((item) => item._id === communityId);
    if (!community) return;

    const nextJoined = !joinedIds[communityId];
    if (community.isCreator && !nextJoined) {
      setActionError("Community creators cannot leave their own community.");
      return;
    }

    setActionError(null);
    setJoinedIds((prev) => ({
      ...prev,
      [communityId]: nextJoined,
    }));

    try {
      await toggleCommunityMembership(community.name, nextJoined);
      setCommunities((current) =>
        current.map((item) =>
          item._id === communityId ? { ...item, isMember: nextJoined } : item,
        ),
      );
    } catch (err) {
      setJoinedIds((prev) => ({
        ...prev,
        [communityId]: !nextJoined,
      }));
      setActionError(getApiErrorMessage(err, "Failed to update membership."));
    }
  }

  async function handleDeletePost(postId: string) {
    setActionError(null);
    try {
      await deletePost(postId);
      setPosts((current) => current.filter((post) => post._id !== postId));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Failed to remove post."));
    }
  }

  function handleResetFilters() {
    setSelectedCommunity(null);
    setSearchQuery("");
    setActiveMode("for-you");
  }

  function handleOpenCommunity(normalizedName: string | null) {
    if (!normalizedName) {
      setSelectedCommunity(null);
      return;
    }
    navigate(`/c/${normalizedName}`);
  }

  const visiblePosts = filterFeedPosts(posts, searchQuery);
  const activeCommunity = communities.find(
    (c) => c.normalizedName === selectedCommunity
  );

  const headerTitle = selectedCommunity
    ? `c/${activeCommunity?.name ?? selectedCommunity}`
    : MODE_COPY[activeMode].title;

  const headerSubtitle = selectedCommunity
    ? activeCommunity?.description ||
      "Channel discussions, benchmarks, and architectural threads."
    : MODE_COPY[activeMode].subtitle;

  return (
    <AppLayout
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      activeMode={activeMode}
      selectedCommunity={selectedCommunity}
      communities={communities}
      joinedIds={joinedIds}
      postCount={visiblePosts.length}
      onSelectMode={setActiveMode}
      onSelectCommunity={handleOpenCommunity}
      onToggleJoin={handleToggleJoin}
    >
      {actionError && (
        <div
          role="alert"
          className="nexus-card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            padding: "0.75rem 1rem",
            borderColor: "var(--color-danger)",
            color: "var(--color-danger)",
            fontSize: "0.875rem",
          }}
        >
          {actionError}
          <button type="button" onClick={() => setActionError(null)}>Dismiss</button>
        </div>
      )}
      <Feed
        title={headerTitle}
        subtitle={headerSubtitle}
        mode={activeMode}
        sort={sort}
        posts={visiblePosts}
        joinedIds={joinedIds}
        isLoading={isLoading}
        apiUnavailable={apiUnavailable}
        errorMessage={errorMessage}
        hasActiveFilters={Boolean(selectedCommunity || searchQuery.trim())}
        onModeChange={setActiveMode}
        onSortChange={setSort}
        onVote={handleVote}
        onToggleJoin={handleToggleJoin}
        onDeletePost={handleDeletePost}
        onSelectCommunity={(name) => navigate(`/c/${name}`)}
        onResetFilters={handleResetFilters}
      />
    </AppLayout>
  );
}
