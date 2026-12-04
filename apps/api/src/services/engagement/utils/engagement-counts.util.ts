import { ReactionType } from "@prisma/client";
import { CountersSubject, EngagementCounts, ReactionCounter } from "../engagement.types";

export const NO_COUNTS: EngagementCounts = { likes: 0, dislikes: 0, commentCount: 0 };

export const counterOf = (type: ReactionType): ReactionCounter => {
  switch (type) {
    case ReactionType.LIKE:
      return "likes";
    case ReactionType.DISLIKE:
      return "dislikes";
    default: {
      const unhandled: never = type;
      throw new Error(`No counter holds ${String(unhandled)}`);
    }
  }
};

export const REACTION_COUNTERS: ReactionCounter[] = Object.values(ReactionType).map(counterOf);

export const zeroCounters = (): Record<ReactionCounter, number> =>
  Object.fromEntries(REACTION_COUNTERS.map((counter) => [counter, 0])) as Record<
    ReactionCounter,
    number
  >;

export const titleCounters = (titleId: string): CountersSubject => ({ titleId });

export const commentCounters = (commentId: string): CountersSubject => ({ commentId });

export const countsOf = (row: EngagementCounts | null | undefined): EngagementCounts =>
  row ? { likes: row.likes, dislikes: row.dislikes, commentCount: row.commentCount } : NO_COUNTS;
