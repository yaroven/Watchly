import { BASE_LOCALE, Locale, TranslationLocale } from "@common/i18n/locale.const";
import { NameTranslation, TranslationView } from "@common/i18n/translation.types";
import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Genre } from "@models/genre.model";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { rejectDuplicate } from "@repositories/utils/prisma-error.util";
import { GenreInput, GenreWithTranslations } from "@services/genre/genre.types";
import { PrismaService } from "@services/prisma/prisma.service";
import findMissingIds from "./queries/find-missing-ids.query";
import { buildOrderBy, buildWhere, paginate } from "./queries/pagination.query";
import { translationsInclude } from "./queries/translations.query";

@Injectable()
export class GenreRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const row = await this.prisma.genre.findUnique({ where: { id }, select: { id: true } });
    return row !== null;
  }

  @Logged()
  async findMissing(ids: string[] | undefined): Promise<string[]> {
    return findMissingIds(this.prisma.genre, ids);
  }

  @Logged()
  async create(data: GenreInput): Promise<Genre> {
    return rejectDuplicate(async () => {
      const genre = await this.prisma.genre.create({ data });
      return new Genre(genre, BASE_LOCALE);
    }, `Genre with name ${data.name} already exists`);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters: Filter[] = [],
  ): Promise<{ items: Genre[]; totalCount: number }> {
    const where = buildWhere(filters) as Prisma.GenreWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      createdAt: "desc",
    }) as Prisma.GenreOrderByWithRelationInput;

    const { items, totalCount } = await paginate<GenreWithTranslations>(this.prisma.genre, {
      where,
      orderBy,
      page,
      limit,
      extra: {
        include: { _count: { select: { titles: true } }, ...translationsInclude(locale) },
      },
    });

    return { items: items.map((genre) => new Genre(genre, locale)), totalCount };
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Genre | null> {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: { _count: { select: { titles: true } }, ...translationsInclude(locale) },
    });
    return genre ? new Genre(genre, locale) : null;
  }

  @Logged()
  async update(id: string, data: GenreInput): Promise<Genre> {
    return rejectDuplicate(async () => {
      const updated = await this.prisma.genre.update({ where: { id }, data });
      return new Genre(updated, BASE_LOCALE);
    }, `Genre with name ${data.name} already exists`);
  }

  @Logged()
  async delete(id: string): Promise<Genre> {
    const deleted = await this.prisma.genre.delete({ where: { id } });
    return new Genre(deleted, BASE_LOCALE);
  }

  @Logged()
  async listTranslations(genreId: string): Promise<TranslationView<NameTranslation>[]> {
    const rows = await this.prisma.genreTranslation.findMany({
      where: { genreId },
      orderBy: { locale: "asc" },
      select: { locale: true, name: true },
    });
    return rows as TranslationView<NameTranslation>[];
  }

  @Logged()
  async upsertTranslation(
    genreId: string,
    locale: TranslationLocale,
    data: NameTranslation,
  ): Promise<TranslationView<NameTranslation>> {
    return rejectDuplicate(async () => {
      const row = await this.prisma.genreTranslation.upsert({
        where: { genreId_locale: { genreId, locale } },
        create: { genreId, locale, name: data.name },
        update: { name: data.name },
        select: { locale: true, name: true },
      });
      return row as TranslationView<NameTranslation>;
    }, `Genre with name ${data.name} already exists`);
  }

  @Logged()
  async removeTranslation(genreId: string, locale: TranslationLocale): Promise<void> {
    await this.prisma.genreTranslation.deleteMany({ where: { genreId, locale } });
  }
}
