import { Locale } from "@common/i18n/locale.const";
import { PageQuery } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Title } from "@models/title.model";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "@services/prisma/prisma.service";
import watchlistQuery from "./queries/watchlist.query";

@Injectable()
export class WatchlistRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findTitles(
    userId: string,
    page: PageQuery,
    locale: Locale,
  ): Promise<{ items: Title[]; totalCount: number }> {
    const [rows, totalCount] = await Promise.all([
      this.prisma.watchlistItem.findMany(watchlistQuery.titlesPage(userId, page, locale)),
      this.prisma.watchlistItem.count({ where: watchlistQuery.forViewer(userId) }),
    ]);

    return { items: rows.map((row) => new Title(row.title, userId, locale)), totalCount };
  }
}
