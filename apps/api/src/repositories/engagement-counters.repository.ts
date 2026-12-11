import { Logged } from "@decorators/logged.decorator";
import { EngagementCounters, EngagementCounts } from "@models/engagement-counters.model";
import { Injectable } from "@nestjs/common";
import { Prisma, ReactionType } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { ReactionArc } from "@services/reaction/enums/reaction-arc.enum";
import { ReactionCounts, ReactionTarget } from "@services/reaction/reaction.types";
import {
  counterOf,
  REACTION_COUNTERS,
  zeroCounters,
} from "@services/reaction/utils/reaction-counter.util";
import { arcKey } from "@services/reaction/utils/reaction-target.util";
import reactionQuery from "./queries/reaction.query";

export type CountersClient = Pick<PrismaService, "engagementCounters" | "reaction" | "comment">;

@Injectable()
export class EngagementCountersRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async recomputeReactions(
    subject: ReactionTarget,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounters> {
    const grouped = await client.reaction.groupBy({
      by: ["type"],
      where: subject,
      _count: { _all: true },
    });

    const counts = zeroCounters();

    for (const row of grouped) {
      counts[counterOf(row.type)] = row._count._all;
    }

    return this.write(subject, counts, client);
  }

  @Logged()
  async recomputeComments(
    subject: ReactionTarget,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounters> {
    const where: Prisma.CommentWhereInput =
      "titleId" in subject ? { titleId: subject.titleId } : { parentId: subject.commentId };

    const commentCount = await client.comment.count({ where });

    return this.write(subject, { commentCount }, client);
  }

  @Logged()
  async countsForOne(
    subject: ReactionTarget,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounters> {
    const row = await client.engagementCounters.findUnique({ where: subject });
    return new EngagementCounters(row);
  }

  @Logged()
  private async write(
    subject: ReactionTarget,
    counts: Partial<EngagementCounts>,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounters> {
    const row = await client.engagementCounters.upsert({
      where: subject,
      create: { ...subject, ...counts },
      update: counts,
    });

    return new EngagementCounters(row);
  }

  @Logged({ completedLevel: "debug" })
  async subjectIdsAfter(
    arc: ReactionArc,
    after: string | undefined,
    take: number,
  ): Promise<string[]> {
    return reactionQuery.subjectIdsAfter(this.prisma, arc, after, take);
  }

  @Logged({ completedLevel: "debug" })
  async countReactionsBySubject(
    arc: ReactionArc,
    subjectIds: string[],
  ): Promise<{ subjectId: string; type: ReactionType; count: number }[]> {
    const key = arcKey(arc);
    const grouped = await this.prisma.reaction.groupBy({
      by: [key, "type"],
      where: { [key]: { in: subjectIds } },
      _count: { _all: true },
    });

    return grouped.flatMap((row) => {
      const subjectId = row[key];
      return subjectId ? [{ subjectId, type: row.type, count: row._count._all }] : [];
    });
  }

  @Logged({ completedLevel: "debug" })
  async findStoredReactionCounts(
    arc: ReactionArc,
    subjectIds: string[],
  ): Promise<({ subjectId: string } & ReactionCounts)[]> {
    const key = arcKey(arc);
    const rows = await this.prisma.engagementCounters.findMany({
      where: { [key]: { in: subjectIds } },
    });

    return rows.flatMap((row) => {
      const subjectId = row[key];
      if (!subjectId) return [];

      const counts = Object.fromEntries(
        REACTION_COUNTERS.map((counter) => [counter, row[counter]]),
      ) as ReactionCounts;
      return [{ subjectId, ...counts }];
    });
  }
}
