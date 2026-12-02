import { Injectable } from "@nestjs/common";
import { Locale, TranslationLocale } from "../../../common/locale.const";
import { Filter, Sorting } from "../../../common/pagination/pagination.types";
import { NameDescriptionTranslation, TranslationView } from "../../../common/translation.types";
import { PublicUrl, withPublicUrl } from "../../../common/utils/public-url.util";
import { settleAll } from "../../../common/utils/settle-all-or-throw.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ImageService } from "../../../services/image/image.service";
import { SeasonService } from "../../../services/season/season.service";
import { SeasonInput, SeasonView } from "../../../services/season/season.types";
import { VideoService } from "../../../services/video/video.service";

export type SeasonResponseView = PublicUrl<SeasonView, "posterKey", "posterUrl">;

@Injectable()
export class SeasonsService {
  constructor(
    private readonly seasonService: SeasonService,
    private readonly imageService: ImageService,
    private readonly videoService: VideoService,
  ) {}

  private toResponse(season: SeasonView): SeasonResponseView {
    return withPublicUrl(season, "posterKey", "posterUrl", (key) =>
      this.imageService.toPublicUrl(key),
    );
  }

  @Logged()
  async create(data: SeasonInput): Promise<SeasonResponseView> {
    return this.toResponse(await this.seasonService.create(data));
  }

  @Logged()
  async findAll(locale: Locale, filters?: Filter[], sort?: Sorting): Promise<SeasonResponseView[]> {
    const seasons = await this.seasonService.findAll(locale, filters, sort);
    return seasons.map((season) => this.toResponse(season));
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<SeasonResponseView | null> {
    const season = await this.seasonService.findOne(id, locale);
    return season && this.toResponse(season);
  }

  @Logged()
  async update(id: string, data: SeasonInput): Promise<SeasonResponseView> {
    return this.toResponse(await this.seasonService.update(id, data));
  }

  @Logged()
  async delete(id: string): Promise<SeasonResponseView> {
    const { view, stored } = await this.seasonService.delete(id);

    await settleAll(
      [
        () => this.videoService.removeSeasonVideos(stored),
        () => this.imageService.deleteStoredImage(stored.posterKey),
      ],
      (run) => run(),
    );

    return this.toResponse(view);
  }

  @Logged()
  async listTranslations(id: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.seasonService.listTranslations(id);
  }

  @Logged()
  async upsertTranslation(
    id: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.seasonService.upsertTranslation(id, locale, data);
  }

  @Logged()
  async removeTranslation(id: string, locale: TranslationLocale): Promise<void> {
    return this.seasonService.removeTranslation(id, locale);
  }
}
