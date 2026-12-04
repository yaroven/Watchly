import { Injectable } from "@nestjs/common";
import { Logged } from "../decorators/logged.decorator";
import { EngagementCounts } from "../services/engagement/engagement.types";
import { countsOf } from "../services/engagement/utils/engagement-counts.util";
import { PrismaService } from "../services/prisma/prisma.service";
import {
  ReactionTarget,
  reactionWhereUnique,
  subjectWithCounters,
} from "../services/reaction/utils/reaction-target.const";
import { Vote } from "../services/reaction/utils/vote.util";

@Injectable()
export class ReactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findSubjectCounts(target: ReactionTarget): Promise<EngagementCounts | null> {
    const subject = await subjectWithCounters(this.prisma, target);
    return subject ? countsOf(subject.counters) : null;
  }

  @Logged()
  async findVote(target: ReactionTarget, userId: string): Promise<Vote> {
    const row = await this.prisma.reaction.findUnique({
      where: reactionWhereUnique(target, userId),
      select: { type: true },
    });

    return row?.type ?? null;
  }

  @Logged()
  async writeVote(target: ReactionTarget, userId: string, vote: Vote): Promise<void> {
    if (vote === null) {
      await this.prisma.reaction.deleteMany({ where: { ...target, userId } });
    } else {
      await this.prisma.reaction.upsert({
        where: reactionWhereUnique(target, userId),
        create: { ...target, userId, type: vote },
        update: { type: vote },
      });
    }
  }
}
