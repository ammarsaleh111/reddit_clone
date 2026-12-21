import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Compass, Search, UserRound } from "lucide-react";
import api from "../../../services/api";
import { getApiErrorMessage } from "../../../services/authservices";

interface Result {
  _id: string;
  username?: string;
  name?: string;
  bio?: string;
  description?: string;
  avatar?: string;
  icon?: string;
}
interface SearchResult {
  communities?: Result[];
  users?: Result[];
  pagination: { page: number; total: number; totalPages: number };
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const tab = params.get("type") === "users" ? "users" : "communities";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [draft, setDraft] = useState(query);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    setDraft(query);
    setLoading(Boolean(query));
    if (query) {
      api.get<{ data: SearchResult }>("/search/" + tab, {
        params: { q: query, page, limit: 20 },
        signal: controller.signal,
      }).then(({ data }) => {
        if (!controller.signal.aborted) setResult(data.data);
      }).catch(err => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Search failed."));
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }
    return () => controller.abort();
  }, [query, tab, page, retry]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setParams({ q: draft.trim(), type: tab });
  }

  const entries = result?.[tab] ?? [];
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Discover</h1>
        <p className="mt-1 text-sm text-[#A0A6B5]">Find communities and people to follow.</p>
      </div>
      <form onSubmit={search} className="flex gap-2">
        <input aria-label="Search communities or users" value={draft} maxLength={100} onChange={e => setDraft(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-[#353C50] bg-[#151923] p-3" placeholder={tab === "users" ? "Search usernames" : "Search communities"} />
        <button type="submit" className="site-create"><Search size={18} /> Search</button>
      </form>
      <div className="flex gap-2 border-b border-[#30384A] pb-3" aria-label="Search type">
        <button aria-pressed={tab === "communities"} className="search-tab" onClick={() => setParams({ q: query, type: "communities" })}><Compass size={18} /> Communities</button>
        <button aria-pressed={tab === "users"} className="search-tab" onClick={() => setParams({ q: query, type: "users" })}><UserRound size={18} /> Users</button>
      </div>
      {loading ? <p role="status" className="nexus-card p-6 text-[#A0A6B5]">Searching…</p> : error ? <div role="alert" className="nexus-card p-6"><p className="text-rose-300">{error}</p><button className="mt-3 underline" onClick={() => setRetry(n => n + 1)}>Try again</button></div> : !query ? <div className="nexus-card p-6 text-[#A0A6B5]">Enter a name to start searching.</div> : (
        <section aria-label="Search results" className="space-y-3">
          <p role="status" className="text-sm text-[#A0A6B5]">{result?.pagination.total ?? 0} results</p>
          {entries.length === 0 && <p className="nexus-card p-6">No matches found. Try another search.</p>}
          {entries.map(entry => {
            const name = entry.username ?? entry.name ?? "";
            const image = entry.avatar ?? entry.icon;
            return <Link key={entry._id} className="nexus-card flex items-center gap-3 p-4 hover:bg-[#1B2030]" to={(tab === "users" ? "/u/" : "/c/") + encodeURIComponent(name)}>
              {image ? <img src={image} className="h-12 w-12 rounded-full object-cover" alt="" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#292444] text-[#A99BFF]" aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0"><h2 className="font-semibold break-words">{tab === "users" ? "u/" : "c/"}{name}</h2><p className="mt-1 text-sm text-[#A0A6B5] line-clamp-2">{entry.bio || entry.description}</p></div>
            </Link>;
          })}
          {result && result.pagination.totalPages > 1 && <div className="flex items-center justify-between gap-2">
            <button className="search-tab" disabled={page <= 1} onClick={() => setParams({q: query, type: tab, page: String(page - 1)})}>Previous</button>
            <span className="text-sm">Page {page} of {result.pagination.totalPages}</span>
            <button className="search-tab" disabled={page >= result.pagination.totalPages} onClick={() => setParams({q: query, type: tab, page: String(page + 1)})}>Next</button>
          </div>}
        </section>
      )}
    </main>
  );
}
