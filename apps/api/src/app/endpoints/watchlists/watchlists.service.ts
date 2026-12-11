import { Locale } from "@common/i18n/locale.const";
import { PageQuery } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Injectable } from "@nestjs/common";
import { ImageService } from "@services/image/image.service";
import { TitleEngagementService } from "@services/title/title-engagement.service";
import {
  CardViewerTitleEngagementView,
  TitleEngagementView,
} from "@services/title/title-engagement.types";
import { WatchlistService } from "@services/watchlist/watchlist.service";
import { TitleResponseView } from "../titles/titles.service";

export type CardTitleResponseView = TitleResponseView<CardViewerTitleEngagementView>;

@Injectable()
export class WatchlistsService {
  constructor(
    private readonly watchlistService: WatchlistService,
    private readonly engagementService: TitleEngagementService,
    private readonly imageService: ImageService,
  ) {}

  @Logged()
  async findAll(
    viewerId: string,
    page: PageQuery,
    locale: Locale,
  ): Promise<{ items: CardTitleResponseView[]; totalCount: number }> {
    const { items, totalCount } = await this.watchlistService.findTitles(viewerId, page, locale);

    return {
      items: items.map((title) =>
        title.withPublicUrls((key) => this.imageService.toPublicUrl(key)),
      ),
      totalCount,
    };
  }

  @Logged()
  async add(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.engagementService.addToWatchlist(titleId, userId);
  }

  @Logged()
  async remove(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.engagementService.removeFromWatchlist(titleId, userId);
  }
}
