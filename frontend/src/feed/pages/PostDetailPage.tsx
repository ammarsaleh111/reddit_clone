import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../services/authservices";
import { setVote, type VoteValue } from "../../services/voteService";
import {
  createComment,
  deleteComment,
  listPostComments,
  listReplies,
  updateComment,
  type Comment,
} from "../../features/comments/services/commentService";
import { deletePost, fetchPost, updatePost, summarizePost } from "../services/feedService";
import type { FeedPost } from "../types/feed.types";

function getCommentAuthor(comment: Comment): string {
  if (typeof comment.author === "string") return comment.author;
  return comment.author?.username ?? "deleted";
}

function isCommentOwner(
  comment: Comment,
  currentUser: { _id?: string; id?: string; username?: string } | null | undefined,
): boolean {
  if (!currentUser || !comment.author) return false;
  const currentUserId = currentUser._id ?? currentUser.id;
  if (typeof comment.author === "string") {
    return (
      (Boolean(currentUserId) && comment.author === currentUserId) ||
      (Boolean(currentUser.username) && comment.author === currentUser.username)
    );
  }
  return (
    (Boolean(currentUserId) && comment.author._id === currentUserId) ||
    (Boolean(currentUser.username) && comment.author.username === currentUser.username)
  );
}

interface CommentThreadProps {
  comment: Comment;
  postId: string;
  depth?: number;
  currentUser: { _id?: string; id?: string; username?: string } | null | undefined;
  isAuthenticated: boolean;
  canModerate: boolean;
  onRequireLogin: () => void;
  onReplyCreated: () => void;
  onCommentUpdated: (updated: Comment) => void;
  onCommentDeleted: (commentId: string) => void;
}

function CommentThread({
  comment,
  postId,
  depth = 0,
  currentUser,
  isAuthenticated,
  canModerate,
  onRequireLogin,
  onReplyCreated,
  onCommentUpdated,
  onCommentDeleted,
}: CommentThreadProps) {
  const [replies, setReplies] = useState<Comment[]>([]);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingComment, setDeletingComment] = useState(false);
  const [voting, setVoting] = useState(false);
  const votePending = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const canManage = isAuthenticated && isCommentOwner(comment, currentUser);
  const isEdited =
    Boolean(comment.updatedAt) && comment.updatedAt !== comment.createdAt;

  async function handleVote(direction: 1 | -1) {
    if (!isAuthenticated) { onRequireLogin(); return; }
    if (votePending.current) return;
    const previousVote = comment.userVote ?? 0;
    const previousScore = comment.score ?? 0;
    const nextVote: VoteValue = previousVote === direction ? 0 : direction;
    votePending.current = true;
    setVoting(true);
    setError(null);
    onCommentUpdated({ ...comment, userVote: nextVote, score: previousScore + nextVote - previousVote });
    try {
      await setVote("comment", comment._id, nextVote);
    } catch (err) {
      onCommentUpdated({ ...comment, userVote: previousVote, score: previousScore });
      setError(getApiErrorMessage(err, "Unable to update comment vote."));
    } finally {
      votePending.current = false;
      setVoting(false);
    }
  }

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

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = editText.trim();
    if (!content) return;

    setSavingEdit(true);
    setError(null);
    try {
      const updated = await updateComment(comment._id, content);
      onCommentUpdated({ ...comment, ...updated });
      setEditing(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update comment."));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return;

    setDeletingComment(true);
    setError(null);
    try {
      await deleteComment(comment._id);
      onCommentDeleted(comment._id);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete comment."));
      setDeletingComment(false);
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
        {isEdited && <span className="ml-2 italic text-[#7F8899]">(edited)</span>}
      </p>

      {editing ? (
        <form onSubmit={handleEditSubmit} className="mt-2 grid gap-2">
          <textarea
            rows={3}
            maxLength={10000}
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            aria-label={`Edit comment by ${getCommentAuthor(comment)}`}
            className="w-full rounded-lg border border-[#30384A] bg-[#10131B] p-2.5 text-sm text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={savingEdit || !editText.trim()}
              className="rounded-lg bg-[#8B7CFF] px-3 py-1.5 text-xs font-semibold text-[#0B0D12] disabled:opacity-50"
            >
              {savingEdit ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => {
                setEditing(false);
                setEditText(comment.content);
                setError(null);
              }}
              className="rounded-lg border border-[#30384A] px-3 py-1.5 text-xs text-[#9AA3B2] hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#D4D8E1]">
          {comment.content}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#30384A] bg-[#10131B] text-xs">
          <button type="button" aria-label="Upvote comment" aria-pressed={comment.userVote === 1} disabled={voting || editing || deletingComment} onClick={() => void handleVote(1)} className={"rounded-l-lg p-2 " + (comment.userVote === 1 ? "text-[#A99BFF]" : "text-[#A7B0C0] hover:text-white")}><ChevronUp size={16} /></button>
          <span aria-label="Comment score" aria-live="polite" className="min-w-5 text-center font-semibold">{comment.score ?? 0}</span>
          <button type="button" aria-label="Downvote comment" aria-pressed={comment.userVote === -1} disabled={voting || editing || deletingComment} onClick={() => void handleVote(-1)} className={"rounded-r-lg p-2 " + (comment.userVote === -1 ? "text-rose-400" : "text-[#A7B0C0] hover:text-white")}><ChevronDown size={16} /></button>
        </div>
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
        {canManage && !editing && (
            <button
              type="button"
              disabled={deletingComment || voting}
              onClick={() => {
                setEditText(comment.content);
                setEditing(true);
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-[#9AA3B2] hover:text-white disabled:opacity-50"
            >
              <Pencil size={12} /> Edit
            </button>
        )}
        {(canManage || (isAuthenticated && canModerate)) && !editing && (
            <button
              type="button"
              disabled={deletingComment || voting}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 disabled:opacity-50"
            >
              <Trash2 size={12} />
              {deletingComment ? "Deleting..." : "Delete"}
            </button>
        )}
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
              currentUser={currentUser}
              isAuthenticated={isAuthenticated}
              canModerate={canModerate}
              onRequireLogin={onRequireLogin}
              onReplyCreated={onReplyCreated}
              onCommentUpdated={(updatedReply) =>
                setReplies((current) =>
                  current.map((item) =>
                    item._id === updatedReply._id ? updatedReply : item,
                  ),
                )
              }
              onCommentDeleted={(deletedReplyId) => {
                setReplies((current) =>
                  current.filter((item) => item._id !== deletedReplyId),
                );
                onCommentDeleted(deletedReplyId);
              }}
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
  const [editingPost, setEditingPost] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [savingPost, setSavingPost] = useState(false);
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [post, setPost] = useState<FeedPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setEditingPost(false);
    setSummary("");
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
  }, [postId, isAuthenticated]);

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

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!post || savingPost) return;
    setSavingPost(true);
    setError(null);
    try {
      setPost(await updatePost(post._id, { title, ...(post.type === "text" ? { body: content } : { url: content }) }));
      setEditingPost(false);
      setSummary("");
    } catch (err) { setError(getApiErrorMessage(err, "Unable to edit post.")); }
    finally { setSavingPost(false); }
  }

  async function handleSummary() {
    if (!post || summarizing) return;
    if (!isAuthenticated) { navigate("/login"); return; }
    setSummarizing(true);
    setError(null);
    try { setSummary(await summarizePost(post._id)); }
    catch (err) { setError(getApiErrorMessage(err, "Unable to summarize post.")); }
    finally { setSummarizing(false); }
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
              <div className="mt-3 flex flex-wrap gap-2">
                {post.canEdit && !editingPost && <button className="rounded-lg border p-2" onClick={() => { setTitle(post.title); setContent(post.type === "text" ? post.body ?? "" : post.url ?? ""); setEditingPost(true); }}>Edit post</button>}
                <button className="rounded-lg border p-2" disabled={summarizing} onClick={() => void handleSummary()}>{summarizing ? "Summarizing..." : "Summarize post"}</button>
              </div>
              {editingPost && <form onSubmit={savePost} className="mt-3 grid gap-2">
                <input aria-label="Post title" required value={title} onChange={e => setTitle(e.target.value)} className="rounded border bg-[#10131B] p-2" />
                <textarea aria-label={post.type === "text" ? "Post body" : "Post URL"} required value={content} onChange={e => setContent(e.target.value)} className="rounded border bg-[#10131B] p-2" />
                <button disabled={savingPost} className="rounded bg-[#8B7CFF] p-2 text-black">Save changes</button>
                <button type="button" disabled={savingPost} onClick={() => setEditingPost(false)}>Cancel</button>
              </form>}
              {summary && <section className="mt-4 rounded border p-3"><h2 className="font-semibold">AI summary</h2><p className="whitespace-pre-wrap">{summary}</p></section>}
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
                    currentUser={user}
                    isAuthenticated={isAuthenticated}
                    canModerate={Boolean(post.canModerateComments)}
                    onRequireLogin={() => navigate("/login")}
                    onReplyCreated={() =>
                      setPost((current) =>
                        current
                          ? { ...current, commentsCount: current.commentsCount + 1 }
                          : current,
                      )
                    }
                    onCommentUpdated={(updatedComment) =>
                      setComments((current) =>
                        current.map((item) =>
                          item._id === updatedComment._id ? updatedComment : item,
                        ),
                      )
                    }
                    onCommentDeleted={(deletedCommentId) => {
                      setComments((current) =>
                        current.filter((item) => item._id !== deletedCommentId),
                      );
                      setPost((current) =>
                        current
                          ? {
                              ...current,
                              commentsCount: Math.max(0, current.commentsCount - 1),
                            }
                          : current,
                      );
                    }}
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