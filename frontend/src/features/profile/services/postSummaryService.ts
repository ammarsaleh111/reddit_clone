import api from "../../../services/api";

export interface UserPostSummary {
  summary: string;
  themes: string[];
  highlights: string[];
  postsConsidered: number;
  generatedAt: string;
}

export async function summarizeMyPosts(): Promise<UserPostSummary> {
  const { data } = await api.post<{ data: UserPostSummary }>(
    "/v1/users/me/posts/summary",
    {},
    { timeout: 35_000 },
  );
  return data.data;
}
