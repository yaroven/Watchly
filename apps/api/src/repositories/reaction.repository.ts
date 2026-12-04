import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { EngagementCounts } from "@services/engagement/engagement.types";
import { countsOf } from "@services/engagement/utils/engagement-counts.util";
import { PrismaService } from "@services/prisma/prisma.service";
import { ReactionTarget } from "@services/reaction/reaction.types";
import { Vote } from "@services/reaction/utils/vote.util";
import reactionQuery from "./queries/reaction.query";

@Injectable()
export class ReactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findSubjectCounts(target: ReactionTarget): Promise<EngagementCounts | null> {
    const subject = await reactionQuery.subjectWithCounters(this.prisma, target);
    return subject ? countsOf(subject.counters) : null;
  }

  @Logged()
  async findVote(target: ReactionTarget, userId: string): Promise<Vote> {
    const row = await this.prisma.reaction.findUnique({
      where: reactionQuery.whereUnique(target, userId),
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
        where: reactionQuery.whereUnique(target, userId),
        create: { ...target, userId, type: vote },
        update: { type: vote },
      });
    }
  }
}
