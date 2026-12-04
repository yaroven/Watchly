import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Logged } from "../decorators/logged.decorator";
import { CountersSubject, EngagementCounts } from "../services/engagement/engagement.types";
import {
  counterOf,
  countsOf,
  zeroCounters,
} from "../services/engagement/utils/engagement-counts.util";
import { PrismaService } from "../services/prisma/prisma.service";

export type CountersClient = Pick<PrismaService, "engagementCounters" | "reaction" | "comment">;

@Injectable()
export class EngagementCountersRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async recomputeReactions(
    subject: CountersSubject,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounts> {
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
    subject: CountersSubject,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounts> {
    const where: Prisma.CommentWhereInput =
      "titleId" in subject ? { titleId: subject.titleId } : { parentId: subject.commentId };

    const commentCount = await client.comment.count({ where });

    return this.write(subject, { commentCount }, client);
  }

  @Logged()
  async countsForOne(
    subject: CountersSubject,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounts> {
    const row = await client.engagementCounters.findUnique({ where: subject });
    return countsOf(row);
  }

  @Logged()
  private async write(
    subject: CountersSubject,
    counts: Partial<EngagementCounts>,
    client: CountersClient = this.prisma,
  ): Promise<EngagementCounts> {
    const row = await client.engagementCounters.upsert({
      where: subject,
      create: { ...subject, ...counts },
      update: counts,
    });

    return countsOf(row);
  }
}
