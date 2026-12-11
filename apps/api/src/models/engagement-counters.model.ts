import { ReactionCounts, Vote } from "@services/reaction/reaction.types";
import { counterOf, zeroCounters } from "@services/reaction/utils/reaction-counter.util";

export interface EngagementCounts extends ReactionCounts {
  commentCount: number;
}

const voteDelta = (previous: Vote, next: Vote): ReactionCounts => {
  const delta = zeroCounters();

  if (previous) delta[counterOf(previous)] -= 1;
  if (next) delta[counterOf(next)] += 1;

  return delta;
};

export class EngagementCounters implements EngagementCounts {
  readonly likes: number;
  readonly dislikes: number;
  readonly commentCount: number;

  constructor(row: EngagementCounts | null | undefined) {
    this.likes = row?.likes ?? 0;
    this.dislikes = row?.dislikes ?? 0;
    this.commentCount = row?.commentCount ?? 0;
  }

  withVote(previous: Vote, next: Vote): EngagementCounters {
    const delta = voteDelta(previous, next);

    return new EngagementCounters({
      likes: Math.max(0, this.likes + delta.likes),
      dislikes: Math.max(0, this.dislikes + delta.dislikes),
      commentCount: this.commentCount,
    });
  }
}
