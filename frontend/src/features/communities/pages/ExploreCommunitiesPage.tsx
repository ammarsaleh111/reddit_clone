import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { getApiErrorMessage } from "../../../services/authservices";
import {
  createCommunity,
  fetchCommunities,
} from "../../../feed/services/feedService";
import type { FeedCommunity } from "../../../feed/types/feed.types";

type CommunitySort = "popular" | "latest" | "alphabetical";

export default function ExploreCommunitiesPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [communities, setCommunities] = useState<FeedCommunity[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<CommunitySort>("popular");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchCommunities(sort)
      .then((items) => {
        if (active) setCommunities(items);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Unable to load communities."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sort]);

  const visibleCommunities = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = communities.filter(
      (community) =>
        !search ||
        community.name.toLowerCase().includes(search) ||
        community.description?.toLowerCase().includes(search),
    );
    return filtered.sort((a, b) => {
      if (sort === "alphabetical") return a.name.localeCompare(b.name);
      if (sort === "latest") return 0;
      return (b.membersCount ?? 0) - (a.membersCount ?? 0);
    });
  }, [communities, query, sort]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const community = await createCommunity({ name, description });
      navigate(`/c/${encodeURIComponent(community.name)}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create community."));
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B0D12] px-4 py-8 text-[#E6E8EE] sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link to="/" className="text-sm text-[#A7B0C0] hover:text-white">
              ← Back to feed
            </Link>
            <h1 className="mt-3 text-3xl font-bold text-white">
              Explore communities
            </h1>
            <p className="mt-1 text-sm text-[#9AA3B2]">
              Browse live communities or create one of your own.
            </p>
          </div>
        </header>

        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-xl border border-[#252B3A] bg-[#151923] p-5 sm:grid-cols-[1fr_2fr_auto]"
        >
          <input
            aria-label="Community name"
            required
            minLength={3}
            maxLength={21}
            pattern="[A-Za-z0-9_]+"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Community name"
            className="rounded-lg border border-[#30384A] bg-[#10131B] px-3 py-2 text-sm text-white"
          />
          <input
            aria-label="Community description"
            required
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What is this community about?"
            className="rounded-lg border border-[#30384A] bg-[#10131B] px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-sm font-semibold text-[#0B0D12] disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create community"}
          </button>
        </form>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 p-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              aria-label="Search communities"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search communities"
              className="min-w-60 flex-1 rounded-lg border border-[#30384A] bg-[#151923] px-3 py-2 text-sm text-white"
            />
            <select
              aria-label="Sort communities"
              value={sort}
              onChange={(event) => setSort(event.target.value as CommunitySort)}
              className="rounded-lg border border-[#30384A] bg-[#151923] px-3 py-2 text-sm text-white"
            >
              <option value="popular">Most members</option>
              <option value="latest">Recently created</option>
              <option value="alphabetical">Alphabetical</option>
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-[#9AA3B2]">
              Loading communities...
            </p>
          ) : visibleCommunities.length === 0 ? (
            <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-8 text-center text-sm text-[#9AA3B2]">
              No communities found. Create the first one above.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleCommunities.map((community) => (
                <Link
                  key={community._id}
                  to={`/c/${encodeURIComponent(community.name)}`}
                  className="rounded-xl border border-[#252B3A] bg-[#151923] p-5 transition hover:border-[#8B7CFF]"
                >
                  <h2 className="font-semibold text-white">c/{community.name}</h2>
                  <p className="mt-2 line-clamp-3 text-sm text-[#A7B0C0]">
                    {community.description}
                  </p>
                  <p className="mt-4 text-xs text-[#8B7CFF]">
                    {(community.membersCount ?? 0).toLocaleString()} members
                    {community.isMember ? " · Joined" : ""}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
