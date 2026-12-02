import { Injectable } from "@nestjs/common";
import { Locale } from "../../../common/locale.const";
import { withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ImageService } from "../../../services/image/image.service";
import { TitleEngagementService } from "../../../services/title/title-engagement.service";
import {
  CardViewerTitleEngagementView,
  TitleEngagementView,
} from "../../../services/title/title-engagement.types";
import { TitleService } from "../../../services/title/title.service";
import { CardTitleView } from "../../../services/title/title.types";
import { WatchlistService } from "../../../services/watchlist/watchlist.service";
import { TitleResponseView } from "../titles/titles.service";

export type CardTitleResponseView = TitleResponseView<CardViewerTitleEngagementView>;

@Injectable()
export class WatchlistsService {
  constructor(
    private readonly watchlistService: WatchlistService,
    private readonly titleService: TitleService,
    private readonly engagementService: TitleEngagementService,
    private readonly imageService: ImageService,
  ) {}

  @Logged()
  async findAll(
    viewerId: string,
    { page = 1, limit = 10 }: { page?: number; limit?: number },
    locale: Locale,
  ): Promise<{ items: CardTitleResponseView[]; totalCount: number }> {
    const { titleIds, totalCount } = await this.watchlistService.findTitleIds(viewerId, {
      page,
      limit,
    });
    if (titleIds.length === 0) return { items: [], totalCount };

    const titles = await this.titleService.findManyByIds(titleIds, viewerId, locale);
    const byId = new Map(titles.map((title) => [title.id, title]));
    const items = titleIds
      .map((id) => byId.get(id))
      .filter((title): title is CardTitleView => Boolean(title))
      .map((title) =>
        withPublicUrl(title, "posterKey", "posterUrl", (key) => this.imageService.toPublicUrl(key)),
      );

    return { items, totalCount: totalCount - (titleIds.length - items.length) };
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
