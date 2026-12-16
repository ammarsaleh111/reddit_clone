import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  MessageSquare,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../services/authservices";
import {
  createComment,
  listPostComments,
  listReplies,
  type Comment,
} from "../../features/comments/services/commentService";
import { deletePost, fetchPost } from "../services/feedService";
import type { FeedPost } from "../types/feed.types";

function getCommentAuthor(comment: Comment): string {
  if (typeof comment.author === "string") return comment.author;
  return comment.author?.username ?? "deleted";
}

interface CommentThreadProps {
  comment: Comment;
  postId: string;
  depth?: number;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  onReplyCreated: () => void;
}

function CommentThread({
  comment,
  postId,
  depth = 0,
  isAuthenticated,
  onRequireLogin,
  onReplyCreated,
}: CommentThreadProps) {
  const [replies, setReplies] = useState<Comment[]>([]);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleReplies() {
    if (!repliesLoaded) {
      try {
        const result = await listReplies(comment._id);
        setReplies(result.replies);
        setRepliesLoaded(true);
      } catch (err) {
        setError(getApiErrorMessage(err, "Unable to load replies."));
        return;
      }
    }
    setShowReplies((visible) => !visible);
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthenticated) {
      onRequireLogin();
      return;
    }
    const content = replyText.trim();
    if (!content) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createComment(postId, content, comment._id);
      setReplies((current) => [...current, created]);
      setRepliesLoaded(true);
      setShowReplies(true);
      setReplying(false);
      setReplyText("");
      onReplyCreated();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to post reply."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article
      className="rounded-xl border border-[#252B3A] bg-[#151923] p-4"
      style={{ marginLeft: Math.min(depth, 4) * 16 }}
    >
      <p className="text-xs text-[#9AA3B2]">
        <strong className="text-white">@{getCommentAuthor(comment)}</strong>
        <span className="ml-2">{new Date(comment.createdAt).toLocaleString()}</span>
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#D4D8E1]">
        {comment.content}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) onRequireLogin();
            else setReplying((current) => !current);
          }}
          className="text-xs font-medium text-[#A99BFF] hover:text-white"
        >
          Reply
        </button>
        <button
          type="button"
          onClick={() => void toggleReplies()}
          className="text-xs text-[#9AA3B2] hover:text-white"
        >
          {showReplies
            ? "Hide replies"
            : replies.length > 0
              ? `View ${replies.length} repl${replies.length === 1 ? "y" : "ies"}`
              : "View replies"}
        </button>
      </div>

      {replying && (
        <form onSubmit={handleReply} className="mt-3 flex gap-2">
          <input
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            maxLength={10000}
            placeholder="Write a reply..."
            aria-label={`Reply to ${getCommentAuthor(comment)}`}
            className="min-w-0 flex-1 rounded-lg border border-[#30384A] bg-[#10131B] px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={submitting || !replyText.trim()}
            className="rounded-lg bg-[#8B7CFF] px-3 py-2 text-sm font-semibold text-[#0B0D12] disabled:opacity-50"
          >
            {submitting ? "Sending..." : "Reply"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-rose-300">{error}</p>}

      {showReplies && replies.length > 0 && (
        <div className="mt-3 grid gap-3 border-l border-[#30384A] pl-3">
          {replies.map((reply) => (
            <CommentThread
              key={reply._id}
              comment={reply}
              postId={postId}
              depth={depth + 1}
              isAuthenticated={isAuthenticated}
              onRequireLogin={onRequireLogin}
              onReplyCreated={onReplyCreated}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export default function PostDetailPage() {
  const { postId = "" } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [post, setPost] = useState<FeedPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPost(postId), listPostComments(postId)])
      .then(([loadedPost, result]) => {
        if (!active) return;
        setPost(loadedPost);
        setComments(result.comments);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Unable to load thread."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const content = commentBody.trim();
    if (!content) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createComment(postId, content);
      setComments((current) => [...current, created]);
      setPost((current) =>
        current ? { ...current, commentsCount: current.commentsCount + 1 } : current,
      );
      setCommentBody("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to post comment."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeletePost() {
    if (!post || !window.confirm("Remove this post?")) return;
    setDeleting(true);
    setError(null);
    try {
      await deletePost(post._id);
      navigate(post.community ? "/" : "/profile", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove post."));
      setDeleting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B0D12] px-4 py-8 text-[#E6E8EE] sm:px-8">
      <div className="mx-auto grid max-w-3xl gap-5">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#A7B0C0] hover:text-white">
          <ArrowLeft size={16} /> Back to feed
        </Link>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 p-3 text-sm text-rose-300">
            {error}
          </p>
        )}
        {loading ? (
          <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-8 text-center">
            Loading discussion...
          </p>
        ) : !post ? (
          <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-8 text-center">
            Post not found.
          </p>
        ) : (
          <>
            <article className="rounded-xl border border-[#252B3A] bg-[#151923] p-6">
              <p className="text-xs text-[#9AA3B2]">
                {post.community ? (
                  <Link
                    to={`/c/${encodeURIComponent(post.community.normalizedName)}`}
                    className="font-semibold text-[#A99BFF]"
                  >
                    c/{post.community.name}
                  </Link>
                ) : (
                  <Link
                    to={`/u/${encodeURIComponent(post.author.username)}`}
                    className="font-semibold text-[#A99BFF]"
                  >
                    Profile post
                  </Link>
                )}
                <span className="mx-2">·</span>
                Posted by @{post.author.username}
              </p>
              <h1 className="mt-3 text-2xl font-bold text-white">{post.title}</h1>
              {post.body && (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#C3C9D4]">
                  {post.body}
                </p>
              )}
              {post.url && (
                <a
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 break-all text-sm text-[#A99BFF]"
                >
                  {post.url} <ExternalLink size={14} />
                </a>
              )}
              <p className="mt-5 flex items-center gap-2 border-t border-[#30384A] pt-4 text-sm text-[#9AA3B2]">
                <MessageSquare size={15} /> {post.commentsCount} comments
              </p>
              {post.canDelete && (
                <button
                  type="button"
                  onClick={() => void handleDeletePost()}
                  disabled={deleting}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-rose-500/40 px-3 py-2 text-sm text-rose-300 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  {deleting ? "Removing..." : "Remove post"}
                </button>
              )}
            </article>

            <form
              onSubmit={handleCommentSubmit}
              className="grid gap-3 rounded-xl border border-[#252B3A] bg-[#151923] p-5"
            >
              <label htmlFor="new-comment" className="text-sm font-semibold text-white">
                {isAuthenticated ? `Comment as @${user?.username}` : "Sign in to join the thread"}
              </label>
              <textarea
                id="new-comment"
                rows={3}
                maxLength={10000}
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                placeholder="Write a thoughtful comment..."
                className="w-full rounded-lg border border-[#30384A] bg-[#10131B] p-3 text-sm text-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || !commentBody.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2 text-sm font-semibold text-[#0B0D12] disabled:opacity-50"
                >
                  <Send size={14} /> {submitting ? "Posting..." : "Post comment"}
                </button>
              </div>
            </form>

            <section className="grid gap-3">
              <h2 className="font-semibold text-white">Discussion</h2>
              {comments.length === 0 ? (
                <p className="rounded-xl border border-[#252B3A] bg-[#151923] p-6 text-center text-sm text-[#9AA3B2]">
                  No comments yet. Start the discussion above.
                </p>
              ) : (
                comments.map((comment) => (
                  <CommentThread
                    key={comment._id}
                    comment={comment}
                    postId={postId}
                    isAuthenticated={isAuthenticated}
                    onRequireLogin={() => navigate("/login")}
                    onReplyCreated={() =>
                      setPost((current) =>
                        current
                          ? { ...current, commentsCount: current.commentsCount + 1 }
                          : current,
                      )
                    }
                  />
                ))
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
