import { Injectable } from "@nestjs/common";
import { Logged } from "../decorators/logged.decorator";
import { PrismaService } from "../services/prisma/prisma.service";
import watchlistQuery from "../services/watchlist/utils/watchlist.query";

@Injectable()
export class WatchlistRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async findTitleIds(
    userId: string,
    page: { page?: number; limit?: number },
  ): Promise<{ titleIds: string[]; totalCount: number }> {
    const [items, totalCount] = await Promise.all([
      this.prisma.watchlistItem.findMany(watchlistQuery.titleIds(userId, page)),
      this.prisma.watchlistItem.count({ where: watchlistQuery.forViewer(userId) }),
    ]);

    return { titleIds: items.map((item) => item.titleId), totalCount };
  }
}
