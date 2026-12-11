import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { EngagementRelations } from "@services/title/title.types";
import titleQuery from "./queries/title.query";

type EngagementClient = Pick<
  PrismaService,
  "title" | "titleRating" | "watchlistItem" | "titleEngagement"
>;

@Injectable()
export class TitleEngagementRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async rate(titleId: string, userId: string, score: number): Promise<EngagementRelations | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.titleRating.upsert({
        where: { titleId_userId: { titleId, userId } },
        create: { titleId, userId, score },
        update: { score },
      });

      await this.recomputeRatingCounts(tx, titleId);
      return this.readEngagement(tx, titleId, userId);
    });
  }

  @Logged()
  async removeRating(
    titleId: string,
    userId: string,
  ): Promise<{ removed: boolean; rows: EngagementRelations | null }> {
    return this.prisma.$transaction(async (tx) => {
      const deleted = await tx.titleRating.deleteMany({ where: { titleId, userId } });
      if (deleted.count === 0) return { removed: false, rows: null };

      await this.recomputeRatingCounts(tx, titleId);
      return { removed: true, rows: await this.readEngagement(tx, titleId, userId) };
    });
  }

  @Logged()
  async addToWatchlist(titleId: string, userId: string): Promise<EngagementRelations | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.watchlistItem.upsert({
        where: { userId_titleId: { userId, titleId } },
        create: { userId, titleId },
        update: {},
      });

      await this.recomputeWatchlistCounts(tx, titleId);
      return this.readEngagement(tx, titleId, userId);
    });
  }

  @Logged()
  async removeFromWatchlist(titleId: string, userId: string): Promise<EngagementRelations | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.watchlistItem.deleteMany({ where: { userId, titleId } });
      await this.recomputeWatchlistCounts(tx, titleId);
      return this.readEngagement(tx, titleId, userId);
    });
  }

  @Logged()
  async getEngagement(
    titleId: string,
    viewerId: string | null,
  ): Promise<EngagementRelations | null> {
    return this.readEngagement(this.prisma, titleId, viewerId);
  }

  @Logged()
  private async readEngagement(
    client: EngagementClient,
    titleId: string,
    viewerId: string | null,
  ): Promise<EngagementRelations | null> {
    return client.title.findUnique({
      where: { id: titleId },
      select: titleQuery.engagementOnly(viewerId),
    });
  }

  @Logged()
  private async recomputeWatchlistCounts(client: EngagementClient, titleId: string): Promise<void> {
    const watchlistCount = await client.watchlistItem.count({ where: { titleId } });

    await this.writeCounts(client, titleId, { watchlistCount });
  }

  @Logged()
  private async recomputeRatingCounts(client: EngagementClient, titleId: string): Promise<void> {
    const { _avg, _count } = await client.titleRating.aggregate({
      where: { titleId },
      _avg: { score: true },
      _count: { _all: true },
    });

    await this.writeCounts(client, titleId, {
      avgScore: _avg.score,
      ratingCount: _count._all,
    });
  }

  @Logged()
  private async writeCounts(
    client: EngagementClient,
    titleId: string,
    counts: Omit<Prisma.TitleEngagementUncheckedCreateInput, "titleId">,
  ): Promise<void> {
    await client.titleEngagement.upsert({
      where: { titleId },
      create: { titleId, ...counts },
      update: counts,
    });
  }
}
