import { BASE_LOCALE, Locale, TranslationLocale } from "@common/i18n/locale.const";
import { NameTranslation, TranslationView } from "@common/i18n/translation.types";
import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Genre } from "@models/genre.model";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { GenreRepository } from "@repositories/genre.repository";
import { GenreInput } from "./genre.types";

@Injectable()
export class GenreService {
  constructor(private readonly genres: GenreRepository) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.genres.exists(id);
  }

  @Logged()
  async findMissing(ids: string[] | undefined): Promise<string[]> {
    return this.genres.findMissing(ids);
  }

  @Logged()
  async create(data: GenreInput): Promise<Genre> {
    return this.genres.create(data);
  }

  @Logged()
  async findAll(
    query: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: Genre[]; totalCount: number }> {
    return this.genres.findAll(query, locale, sort, filters);
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Genre | null> {
    return this.genres.findOne(id, locale);
  }

  @Logged()
  async update(id: string, data: GenreInput): Promise<Genre> {
    return this.genres.update(id, data);
  }

  @Logged()
  async delete(id: string): Promise<Genre> {
    const genre = await this.genres.findOne(id, BASE_LOCALE);
    if (!genre) {
      throw new NotFoundException(`Genre with id ${id} not found`);
    }
    if (genre.titleCount) {
      throw new BadRequestException(
        `Genre "${genre.name}" is still assigned to ${genre.titleCount} title(s) — remove it from every title first`,
      );
    }

    return this.genres.delete(id);
  }

  @Logged()
  async listTranslations(genreId: string): Promise<TranslationView<NameTranslation>[]> {
    return this.genres.listTranslations(genreId);
  }

  @Logged()
  async upsertTranslation(
    genreId: string,
    locale: TranslationLocale,
    data: NameTranslation,
  ): Promise<TranslationView<NameTranslation>> {
    return this.genres.upsertTranslation(genreId, locale, data);
  }

  @Logged()
  async removeTranslation(genreId: string, locale: TranslationLocale): Promise<void> {
    return this.genres.removeTranslation(genreId, locale);
  }
}
