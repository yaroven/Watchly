import { Locale, TranslationLocale } from "@common/i18n/locale.const";
import { NameDescriptionTranslation, TranslationView } from "@common/i18n/translation.types";
import { Filter, Sorting } from "@common/pagination/pagination.types";
import { settleAll } from "@common/utils/settle-all.util";
import { Logged } from "@decorators/logged.decorator";
import { Season } from "@models/season.model";
import { Injectable, NotFoundException } from "@nestjs/common";
import { SeasonRepository } from "@repositories/season.repository";
import { ImageService } from "../image/image.service";
import { TitleService } from "../title/title.service";
import { VideoService } from "../video/video.service";
import { SeasonInput } from "./season.types";

@Injectable()
export class SeasonService {
  constructor(
    private readonly seasons: SeasonRepository,
    private readonly titleService: TitleService,
    private readonly imageService: ImageService,
    private readonly videoService: VideoService,
  ) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.seasons.exists(id);
  }

  @Logged()
  async findMissing(ids: string[] | undefined): Promise<string[]> {
    return this.seasons.findMissing(ids);
  }

  @Logged()
  async create(data: SeasonInput): Promise<Season> {
    await this.assertTitleExists(data.titleId);

    return this.seasons.create(data);
  }

  @Logged()
  async findAll(locale: Locale, filters?: Filter[], sort?: Sorting): Promise<Season[]> {
    return this.seasons.findAll(locale, filters, sort);
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Season | null> {
    return this.seasons.findOne(id, locale);
  }

  @Logged()
  async update(id: string, data: SeasonInput): Promise<Season> {
    await this.assertTitleExists(data.titleId);

    return this.seasons.update(id, data);
  }

  @Logged()
  private async assertTitleExists(titleId: string): Promise<void> {
    if (!(await this.titleService.exists(titleId))) {
      throw new NotFoundException(`Title with id ${titleId} not found`);
    }
  }

  @Logged()
  async delete(id: string): Promise<Season> {
    const stored = await this.seasons.findAssets(id);
    if (!stored) throw new NotFoundException(`Season with id ${id} not found`);

    const deleted = await this.seasons.delete(id);

    await settleAll(
      [
        () => this.videoService.removeSeasonVideos(stored),
        () => this.imageService.deleteStoredImage(stored.posterKey),
      ],
      (run) => run(),
    );

    return deleted;
  }

  @Logged()
  async listTranslations(seasonId: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.seasons.listTranslations(seasonId);
  }

  @Logged()
  async upsertTranslation(
    seasonId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.seasons.upsertTranslation(seasonId, locale, data);
  }

  @Logged()
  async removeTranslation(seasonId: string, locale: TranslationLocale): Promise<void> {
    return this.seasons.removeTranslation(seasonId, locale);
  }
}
