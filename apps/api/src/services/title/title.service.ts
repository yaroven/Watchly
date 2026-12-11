import { Locale, TranslationLocale } from "@common/i18n/locale.const";
import { NameDescriptionTranslation, TranslationView } from "@common/i18n/translation.types";
import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import assertReferenced from "@common/utils/assert-referenced.util";
import { settleAll } from "@common/utils/settle-all.util";
import { Logged } from "@decorators/logged.decorator";
import { Title } from "@models/title.model";
import { Injectable, NotFoundException } from "@nestjs/common";
import { TitleRepository } from "@repositories/title.repository";
import { GenreService } from "../genre/genre.service";
import { ImageService } from "../image/image.service";
import { VideoService } from "../video/video.service";
import { TitleInput } from "./title.types";

@Injectable()
export class TitleService {
  constructor(
    private readonly titles: TitleRepository,
    private readonly genreService: GenreService,
    private readonly imageService: ImageService,
    private readonly videoService: VideoService,
  ) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.titles.exists(id);
  }

  @Logged()
  async create(data: TitleInput): Promise<Title> {
    assertReferenced(await this.genreService.findMissing(data.genreIds), "Genres");

    return this.titles.create(data);
  }

  @Logged()
  async findAll(
    query: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters?: Filter[],
    viewerId?: string,
  ): Promise<{ items: Title[]; totalCount: number }> {
    return this.titles.findAll(query, locale, sort, filters, viewerId);
  }

  @Logged()
  async findOne(id: string, locale: Locale, viewerId?: string): Promise<Title | null> {
    return this.titles.findOne(id, locale, viewerId);
  }

  @Logged()
  async update(id: string, data: TitleInput, viewerId?: string): Promise<Title> {
    if (!(await this.titles.exists(id)))
      throw new NotFoundException(`Title with id ${id} not found`);
    assertReferenced(await this.genreService.findMissing(data.genreIds), "Genres");

    return this.titles.update(id, data, viewerId);
  }

  @Logged()
  async delete(id: string): Promise<Title> {
    const stored = await this.titles.findAssets(id);
    if (!stored) throw new NotFoundException(`Title with id ${id} not found`);

    const deleted = await this.titles.delete(id);

    await settleAll(
      [
        () => this.videoService.removeTitleVideos(stored),
        () => this.imageService.deleteStoredImage(stored.posterKey),
        ...stored.seasons.map(
          (season) => () => this.imageService.deleteStoredImage(season.posterKey),
        ),
      ],
      (run) => run(),
    );

    return deleted.withoutPoster();
  }

  @Logged()
  async listTranslations(titleId: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.titles.listTranslations(titleId);
  }

  @Logged()
  async upsertTranslation(
    titleId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.titles.upsertTranslation(titleId, locale, data);
  }

  @Logged()
  async removeTranslation(titleId: string, locale: TranslationLocale): Promise<void> {
    return this.titles.removeTranslation(titleId, locale);
  }
}
