import { ReactionType } from "@prisma/client";
import { ReactionCounter, ReactionCounts } from "../reaction.types";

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

export const zeroCounters = (): ReactionCounts =>
  Object.fromEntries(REACTION_COUNTERS.map((counter) => [counter, 0])) as ReactionCounts;
