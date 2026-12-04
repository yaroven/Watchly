import { Injectable } from "@nestjs/common";
import { ExternalRatingSource } from "@prisma/client";
import { Logged } from "../decorators/logged.decorator";
import { ExternalRating } from "../models/external-rating.model";
import { TitleToSync } from "../services/external-ratings/external-ratings.types";
import { PrismaService } from "../services/prisma/prisma.service";

const TITLE_SELECTION = {
  id: true,
  name: true,
  releaseDate: true,
  externalIds: {
    where: { source: ExternalRatingSource.IMDB },
    select: { externalId: true },
  },
} as const;

@Injectable()
export class ExternalRatingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findTitleToSync(titleId: string): Promise<TitleToSync | null> {
    return this.prisma.title.findUnique({ where: { id: titleId }, select: TITLE_SELECTION });
  }

  @Logged({ completedLevel: "debug" })
  async titlesToSyncAfter(cursor: string | undefined, take: number): Promise<TitleToSync[]> {
    return this.prisma.title.findMany({
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: "asc" },
      select: TITLE_SELECTION,
    });
  }

  @Logged()
  async rememberImdbId(titleId: string, externalId: string): Promise<void> {
    await this.prisma.titleExternalId.upsert({
      where: { titleId_source: { titleId, source: ExternalRatingSource.IMDB } },
      update: { externalId },
      create: { titleId, source: ExternalRatingSource.IMDB, externalId },
    });
  }

  @Logged()
  async upsertRating(
    titleId: string,
    source: ExternalRatingSource,
    rating: number,
    votesCount: number | null,
  ): Promise<void> {
    await this.prisma.externalRatings.upsert({
      where: { titleId_source: { titleId, source } },
      update: { rating, votesCount },
      create: { titleId, source, rating, votesCount },
    });
  }

  @Logged()
  async findForTitle(titleId: string): Promise<ExternalRating[]> {
    const ratings = await this.prisma.externalRatings.findMany({ where: { titleId } });
    return ratings.map((row) => new ExternalRating(row));
  }
}
