import api from "../../../services/api";

export interface Comment {
  _id: string;
  post: string;
  parent: string | null;
  author: { _id: string; username: string } | string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CommentResponse {
  data: { comment: Comment };
}

export async function listPostComments(postId: string, page = 1) {
  const { data } = await api.get<{
    data: { comments: Comment[]; pagination: Pagination };
  }>(/comments/posts/${encodeURIComponent(postId)}, { params: { page } });

  return data.data;
}

export async function listReplies(commentId: string, page = 1) {
  const { data } = await api.get<{
    data: { replies: Comment[]; pagination: Pagination };
  }>(/comments/${encodeURIComponent(commentId)}/replies, {
    params: { page },
  });

  return data.data;
}

export async function getComment(commentId: string) {
  const { data } = await api.get<CommentResponse>(
    /comments/${encodeURIComponent(commentId)},
  );

  return data.data.comment;
}

export async function createComment(
  postId: string,
  content: string,
  parentId?: string,
) {
  const { data } = await api.post<CommentResponse>("/comments", {
    post: postId,
    content,
    parent: parentId,
  });

  return data.data.comment;
}

export async function updateComment(commentId: string, content: string) {
  const { data } = await api.patch<CommentResponse>(
    /comments/${encodeURIComponent(commentId)},
    { content },
  );

  return data.data.comment;
}

export async function deleteComment(commentId: string) {
  await api.delete(/comments/${encodeURIComponent(commentId)});
}
