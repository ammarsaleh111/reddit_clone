import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../../services/authservices";
import { fetchProfileConnections } from "../../profile/services/profileActivityService";
import type { ProfileConnection } from "../../profile/types/profile.types";

export default function FollowersPage() {
  const { username = "" } = useParams<{ username: string }>();
  const location = useLocation();
  const relationship = location.pathname.endsWith("/following")
    ? "following"
    : "followers";
  const [users, setUsers] = useState<ProfileConnection[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadConnections() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchProfileConnections(username, relationship);
        if (active) {
          setUsers(result.users);
          setTotal(result.total);
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(requestError, `Unable to load ${relationship}.`),
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    if (username) void loadConnections();
    return () => {
      active = false;
    };
  }, [relationship, username]);

  const title = relationship === "followers" ? "Followers" : "Following";

  return (
    <main className="min-h-screen bg-[#0B0D12] px-4 py-8 text-[#F3F4F8]">
      <div className="mx-auto max-w-2xl">
        <Link
          to={`/u/${encodeURIComponent(username)}`}
          className="text-sm text-[#A99BFF] hover:underline"
        >
          Back to @{username}
        </Link>
        <h1 className="mt-5 text-2xl font-bold">
          {title} <span className="text-[#737B8D]">({total})</span>
        </h1>

        {error && (
          <p role="alert" className="mt-5 text-sm text-rose-300">
            {error}
          </p>
        )}
        {isLoading ? (
          <p className="mt-6 text-sm text-[#A0A6B5]">Loading {title.toLowerCase()}...</p>
        ) : error ? null : users.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#252B38] bg-[#151923] p-8 text-center text-sm text-[#A0A6B5]">
            No {title.toLowerCase()} yet.
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-[#252B38] rounded-xl border border-[#252B38] bg-[#151923]">
            {users.map((account) => (
              <li key={account.id}>
                <Link
                  to={`/u/${encodeURIComponent(account.username)}`}
                  className="flex items-center gap-3 p-4 hover:bg-[#1B2030]"
                >
                  {account.avatar ? (
                    <img
                      src={account.avatar}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#292444] font-semibold text-[#A99BFF]">
                      {account.username.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="font-semibold">@{account.username}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!isLoading && total > users.length && (
          <p className="mt-3 text-xs text-[#737B8D]">
            Showing {users.length} of {total}.
          </p>
        )}
      </div>
    </main>
  );
}
