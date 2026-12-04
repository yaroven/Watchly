export type CountersSubject = { titleId: string } | { commentId: string };

export interface EngagementCounts {
  likes: number;
  dislikes: number;
  commentCount: number;
}

export type ReactionCounter = Exclude<keyof EngagementCounts, "commentCount">;
