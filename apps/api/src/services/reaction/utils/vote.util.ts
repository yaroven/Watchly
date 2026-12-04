import { ReactionType } from "@prisma/client";
import { EngagementCounts, ReactionCounter } from "@services/engagement/engagement.types";
import { counterOf, zeroCounters } from "@services/engagement/utils/engagement-counts.util";

export type Vote = ReactionType | null;

export type VoteDelta = Record<ReactionCounter, number>;

export const voteDelta = (previous: Vote, next: Vote): VoteDelta => {
  const delta = zeroCounters();

  if (previous) delta[counterOf(previous)] -= 1;
  if (next) delta[counterOf(next)] += 1;

  return delta;
};

export const withVoteDelta = (
  stored: EngagementCounts,
  previous: Vote,
  next: Vote,
): EngagementCounts => {
  const delta = voteDelta(previous, next);

  return {
    ...stored,
    likes: Math.max(0, stored.likes + delta.likes),
    dislikes: Math.max(0, stored.dislikes + delta.dislikes),
  };
};
