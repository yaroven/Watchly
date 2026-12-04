import { BASE_LOCALE, Locale, TranslationLocale } from "@common/locale.const";
import { paginate } from "@common/pagination/paginate.util";
import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { buildOrderBy } from "@common/pagination/prisma-query.util";
import { NameDescriptionTranslation, TranslationView } from "@common/translation.types";
import { Logged } from "@decorators/logged.decorator";
import { Title } from "@models/title.model";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { TitleAssets, TitleInput, TitleWithEngagement } from "@services/title/title.types";
import { buildTitleWhere } from "./queries/title-filter.query";
import titleQuery from "./queries/title.query";

@Injectable()
export class TitleRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const title = await this.prisma.title.findUnique({ where: { id }, select: { id: true } });
    return title !== null;
  }

  @Logged()
  async create({ genreIds, ...rest }: TitleInput): Promise<Title> {
    const title = await this.prisma.title.create({
      data: {
        ...rest,
        genres: titleQuery.attachGenres(genreIds),
      },
      include: titleQuery.base(BASE_LOCALE),
    });
    return new Title(title, null, BASE_LOCALE);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters: Filter[] = [],
    viewerId?: string,
  ): Promise<{ items: Title[]; totalCount: number }> {
    const where = buildTitleWhere(filters);
    const orderBy = (buildOrderBy(sort) ?? {
      createdAt: "desc",
    }) as Prisma.TitleOrderByWithRelationInput;

    const { items, totalCount } = await paginate<TitleWithEngagement>(this.prisma.title, {
      where,
      orderBy,
      page,
      limit,
      extra: { include: titleQuery.withEngagement(viewerId ?? null, locale) },
    });

    return {
      items: items.map((title) => new Title(title, viewerId ?? null, locale)),
      totalCount,
    };
  }

  @Logged()
  async findOne(id: string, locale: Locale, viewerId?: string): Promise<Title | null> {
    const title = (await this.prisma.title.findUnique({
      where: { id },
      include: titleQuery.withEngagement(viewerId ?? null, locale),
    })) as TitleWithEngagement | null;
    if (!title) return null;

    return new Title(title, viewerId ?? null, locale);
  }

  @Logged()
  async update(id: string, { genreIds, ...rest }: TitleInput, viewerId?: string): Promise<Title> {
    const updated = (await this.prisma.title.update({
      where: { id },
      data: {
        ...rest,
        genres: titleQuery.replaceGenres(genreIds),
      },
      include: titleQuery.withEngagement(viewerId ?? null, BASE_LOCALE),
    })) as TitleWithEngagement;

    return new Title(updated, viewerId ?? null, BASE_LOCALE);
  }

  @Logged()
  async findAssets(id: string): Promise<TitleAssets | null> {
    return this.prisma.title.findUnique({ where: { id }, include: titleQuery.assets() });
  }

  @Logged()
  async delete(id: string): Promise<Title> {
    return new Title(
      await this.prisma.title.delete({ where: { id }, include: titleQuery.deleted() }),
      null,
      BASE_LOCALE,
    );
  }

  @Logged()
  async listTranslations(titleId: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    const rows = await this.prisma.titleTranslation.findMany({
      where: { titleId },
      orderBy: { locale: "asc" },
      select: { locale: true, name: true, description: true },
    });
    return rows as TranslationView<NameDescriptionTranslation>[];
  }

  @Logged()
  async upsertTranslation(
    titleId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    const row = await this.prisma.titleTranslation.upsert({
      where: { titleId_locale: { titleId, locale } },
      create: { titleId, locale, name: data.name, description: data.description },
      update: { name: data.name, description: data.description },
      select: { locale: true, name: true, description: true },
    });
    return row as TranslationView<NameDescriptionTranslation>;
  }

  @Logged()
  async removeTranslation(titleId: string, locale: TranslationLocale): Promise<void> {
    await this.prisma.titleTranslation.deleteMany({ where: { titleId, locale } });
  }
}
