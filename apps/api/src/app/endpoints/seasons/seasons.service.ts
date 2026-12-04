import { Injectable } from "@nestjs/common";
import { Locale, TranslationLocale } from "../../../common/locale.const";
import { Filter, Sorting } from "../../../common/pagination/pagination.types";
import { NameDescriptionTranslation, TranslationView } from "../../../common/translation.types";
import { Logged } from "../../../decorators/logged.decorator";
import { PublicSeason, Season } from "../../../models/season.model";
import { ImageService } from "../../../services/image/image.service";
import { SeasonService } from "../../../services/season/season.service";
import { SeasonInput } from "../../../services/season/season.types";

export type SeasonResponseView = PublicSeason;

@Injectable()
export class SeasonsService {
  constructor(
    private readonly seasonService: SeasonService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(season: Season): SeasonResponseView {
    return season.withPublicUrls((key) => this.imageService.toPublicUrl(key));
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
    return this.toResponse(await this.seasonService.delete(id));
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
