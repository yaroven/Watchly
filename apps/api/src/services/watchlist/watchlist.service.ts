import { Injectable } from "@nestjs/common";
import { Logged } from "../../decorators/logged.decorator";
import { WatchlistRepository } from "../../repositories/watchlist.repository";

@Injectable()
export class WatchlistService {
  constructor(private readonly watchlist: WatchlistRepository) {}

  @Logged()
  async findTitleIds(
    userId: string,
    page: { page?: number; limit?: number },
  ): Promise<{ titleIds: string[]; totalCount: number }> {
    return this.watchlist.findTitleIds(userId, page);
  }
}
