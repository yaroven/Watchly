import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BASE_LOCALE, Locale, TranslationLocale } from "../../common/locale.const";
import { paginate } from "../../common/pagination/paginate.util";
import { Filter, PageQuery, Sorting } from "../../common/pagination/pagination.types";
import { buildOrderBy } from "../../common/pagination/prisma-query.util";
import { NameDescriptionTranslation, TranslationView } from "../../common/translation.types";
import { Logged } from "../../decorators/logged.decorator";
import assertGenresExist from "../genre/utils/assert-genres-exist.util";
import { PrismaService } from "../prisma/prisma.service";
import { titleEngagementViewFromRelations, withoutVote } from "./title-engagement.mapper";
import { titleViewWithoutEngagement, toTitleView } from "./title.mapper";
import { CardTitleView, DeletedTitle, TitleInput, TitleView } from "./title.types";
import assertTitleExists from "./utils/assert-title-exists.util";
import { buildTitleWhere } from "./utils/title-filter.query";
import titleQuery, { TitleWithEngagement } from "./utils/title.query";

@Injectable()
export class TitleService {
  constructor(private readonly prisma: PrismaService) {}

  private toView(title: TitleWithEngagement, viewerId: string | null, locale: Locale): TitleView {
    return toTitleView(
      title,
      titleEngagementViewFromRelations(title, viewerId),
      title.posterKey,
      locale,
    );
  }

  @Logged()
  async create({ genreIds, ...rest }: TitleInput): Promise<TitleView> {
    await assertGenresExist(this.prisma, genreIds);

    const title = await this.prisma.title.create({
      data: {
        ...rest,
        genres: titleQuery.attachGenres(genreIds),
      },
      include: titleQuery.base(BASE_LOCALE),
    });
    return titleViewWithoutEngagement(title);
  }

  @Logged()
  async findAll(
    { page = 1, limit = 10 }: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters: Filter[] = [],
    viewerId?: string,
  ): Promise<{ items: TitleView[]; totalCount: number }> {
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
      items: items.map((title) => this.toView(title, viewerId ?? null, locale)),
      totalCount,
    };
  }

  @Logged()
  async findOne(id: string, locale: Locale, viewerId?: string): Promise<TitleView | null> {
    const title = (await this.prisma.title.findUnique({
      where: { id },
      include: titleQuery.withEngagement(viewerId ?? null, locale),
    })) as TitleWithEngagement | null;
    if (!title) return null;

    return this.toView(title, viewerId ?? null, locale);
  }

  @Logged()
  async update(
    id: string,
    { genreIds, ...rest }: TitleInput,
    viewerId?: string,
  ): Promise<TitleView> {
    await assertTitleExists(this.prisma, id);
    await assertGenresExist(this.prisma, genreIds);

    const updated = (await this.prisma.title.update({
      where: { id },
      data: {
        ...rest,
        genres: titleQuery.replaceGenres(genreIds),
      },
      include: titleQuery.withEngagement(viewerId ?? null, BASE_LOCALE),
    })) as TitleWithEngagement;

    return this.toView(updated, viewerId ?? null, BASE_LOCALE);
  }

  @Logged()
  async delete(id: string): Promise<DeletedTitle> {
    const title = await this.prisma.title.findUnique({
      where: { id },
      include: titleQuery.assets(),
    });

    if (!title) {
      throw new NotFoundException(`Title with id ${id} not found`);
    }

    const deleted = await this.prisma.title.delete({
      where: { id },
      include: titleQuery.deleted(),
    });

    return { view: titleViewWithoutEngagement(deleted), stored: title };
  }

  @Logged()
  async findManyByIds(
    titleIds: string[],
    viewerId: string | null,
    locale: Locale,
  ): Promise<CardTitleView[]> {
    if (titleIds.length === 0) return [];

    const titles = (await this.prisma.title.findMany({
      where: { id: { in: titleIds } },
      include: titleQuery.withEngagement(viewerId, locale),
    })) as TitleWithEngagement[];

    return titles.map((title) => {
      const view = this.toView(title, viewerId, locale);
      return { ...view, engagement: withoutVote(view.engagement) };
    });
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
