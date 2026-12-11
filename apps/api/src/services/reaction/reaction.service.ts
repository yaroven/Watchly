import { Logged } from "@decorators/logged.decorator";
import { EngagementCounts } from "@models/engagement-counters.model";
import { Injectable } from "@nestjs/common";
import { ReactionType } from "@prisma/client";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { ReactionRepository } from "@repositories/reaction.repository";
import { ReactionRecountScheduler } from "../queues/reaction-recount/reaction-recount-scheduler.service";
import { RedisUnavailableError } from "../redis/redis.error";
import { ReactionTarget, Vote } from "./reaction.types";
import { subjectNotFound } from "./utils/reaction-target.util";

export type ReactionResult = EngagementCounts & { myReaction: Vote };

@Injectable()
export class ReactionService {
  constructor(
    private readonly reactions: ReactionRepository,
    private readonly counters: EngagementCountersRepository,
    private readonly recounts: ReactionRecountScheduler,
  ) {}

  @Logged()
  async setVote(
    target: ReactionTarget,
    userId: string,
    type: ReactionType,
  ): Promise<ReactionResult> {
    return this.cast(target, userId, type);
  }

  @Logged()
  async clearVote(target: ReactionTarget, userId: string): Promise<ReactionResult> {
    return this.cast(target, userId, null);
  }

  @Logged()
  private async cast(target: ReactionTarget, userId: string, vote: Vote): Promise<ReactionResult> {
    const stored = await this.reactions.findSubjectCounts(target);
    if (!stored) throw subjectNotFound(target);

    const previous = await this.reactions.findVote(target, userId);

    await this.reactions.writeVote(target, userId, vote);

    try {
      await this.recounts.scheduleRecount(target);
    } catch (error) {
      if (!(error instanceof RedisUnavailableError)) throw error;

      const recounted = await this.counters.recomputeReactions(target);
      return { ...recounted, myReaction: vote };
    }

    return { ...stored.withVote(previous, vote), myReaction: vote };
  }
}
