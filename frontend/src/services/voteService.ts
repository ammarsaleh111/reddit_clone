import api from "./api";

export type VoteTarget = "post" | "comment";
export type VoteValue = 1 | -1 | 0;

export interface VoteState {
  score: number;
  userVote: VoteValue;
  upvotes: number;
  downvotes: number;
}

function votePath(targetType: VoteTarget, targetId: string) {
  return `/votes/${targetType}/${encodeURIComponent(targetId)}`;
}

export async function setVote(
  targetType: VoteTarget,
  targetId: string,
  value: VoteValue,
): Promise<void> {
  if (value === 0) {
    await api.delete(votePath(targetType, targetId));
    return;
  }

  await api.post("/votes", { targetType, target: targetId, value });
}

export async function getVoteSummary(
  targetType: VoteTarget,
  targetId: string,
): Promise<VoteState> {
  const { data } = await api.get<{ data: VoteState }>(
    votePath(targetType, targetId),
  );
  return data.data;
}
