import { Locale } from "@common/i18n/locale.const";
import { PageQuery } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { WatchlistRepository } from "@repositories/watchlist.repository";
import { CardTitleView } from "../title/title.types";

@Injectable()
export class WatchlistService {
  constructor(private readonly watchlist: WatchlistRepository) {}

  @Logged()
  async findTitles(
    userId: string,
    page: PageQuery,
    locale: Locale,
  ): Promise<{ items: CardTitleView[]; totalCount: number }> {
    const { items, totalCount } = await this.watchlist.findTitles(userId, page, locale);

    return { items: items.map((title) => title.asCard()), totalCount };
  }
}
