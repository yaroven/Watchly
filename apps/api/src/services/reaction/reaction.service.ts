import { Injectable } from "@nestjs/common";
import { ReactionType } from "@prisma/client";
import { Logged } from "../../decorators/logged.decorator";
import {
  countsOf,
  EngagementCountersService,
  EngagementCounts,
} from "../engagement/engagement-counters.service";
import { PrismaService } from "../prisma/prisma.service";
import { ReactionFlushScheduler } from "../queues/reaction-flush/reaction-flush-scheduler.service";
import { RedisUnavailableError } from "../redis/redis.error";
import {
  ReactionTarget,
  reactionWhereUnique,
  subjectNotFound,
  subjectWithCounters,
} from "./utils/reaction-target.const";
import { rowVote } from "./utils/vote.query";
import { Vote, withVoteDelta } from "./utils/vote.util";

export type ReactionResult = EngagementCounts & { myReaction: Vote };

@Injectable()
export class ReactionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly counters: EngagementCountersService,
    private readonly recounts: ReactionFlushScheduler,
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
    const subject = await subjectWithCounters(this.prisma, target);
    if (!subject) throw subjectNotFound(target);

    const previous = await rowVote(this.prisma, target, userId);

    if (vote === null) {
      await this.prisma.reaction.deleteMany({ where: { ...target, userId } });
    } else {
      await this.prisma.reaction.upsert({
        where: reactionWhereUnique(target, userId),
        create: { ...target, userId, type: vote },
        update: { type: vote },
      });
    }

    try {
      await this.recounts.scheduleRecount(target);
    } catch (error) {
      if (!(error instanceof RedisUnavailableError)) throw error;

      const recounted = await this.counters.recomputeReactions(target, this.prisma);
      return { ...recounted, myReaction: vote };
    }

    return { ...withVoteDelta(countsOf(subject.counters), previous, vote), myReaction: vote };
  }
}
