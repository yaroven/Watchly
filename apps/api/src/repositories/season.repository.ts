import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BASE_LOCALE, Locale, TranslationLocale } from "../common/locale.const";
import { Filter, Sorting } from "../common/pagination/pagination.types";
import { buildOrderBy, buildWhere } from "../common/pagination/prisma-query.util";
import { NameDescriptionTranslation, TranslationView } from "../common/translation.types";
import { translationsQuery } from "../common/utils/localize.util";
import { isPrismaError } from "../common/utils/prisma-error.util";
import { Logged } from "../decorators/logged.decorator";
import { Season } from "../models/season.model";
import { PrismaService } from "../services/prisma/prisma.service";
import { SeasonAssets, SeasonInput } from "../services/season/season.types";
import assertTitleExists from "../services/title/utils/assert-title-exists.util";

const duplicateNumber = ({ number }: SeasonInput): BadRequestException =>
  new BadRequestException(`Season with number ${number} already exists for this title`);

@Injectable()
export class SeasonRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async create(data: SeasonInput): Promise<Season> {
    await assertTitleExists(this.prisma, data.titleId);

    try {
      const season = await this.prisma.season.create({ data });
      return new Season(season, BASE_LOCALE);
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw duplicateNumber(data);
      throw error;
    }
  }

  @Logged()
  async findAll(locale: Locale, filters: Filter[] = [], sort?: Sorting): Promise<Season[]> {
    const where = buildWhere(filters) as Prisma.SeasonWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      number: "asc",
    }) as Prisma.SeasonOrderByWithRelationInput;

    const seasons = await this.prisma.season.findMany({
      where,
      orderBy,
      ...translationsQuery(locale),
    });
    return seasons.map((season) => new Season(season, locale));
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Season | null> {
    const season = await this.prisma.season.findUnique({
      where: { id },
      ...translationsQuery(locale),
    });
    return season ? new Season(season, locale) : null;
  }

  @Logged()
  async update(id: string, data: SeasonInput): Promise<Season> {
    await assertTitleExists(this.prisma, data.titleId);

    try {
      const updated = await this.prisma.season.update({ where: { id }, data });
      return new Season(updated, BASE_LOCALE);
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw duplicateNumber(data);
      throw error;
    }
  }

  @Logged()
  async findAssets(id: string): Promise<SeasonAssets | null> {
    return this.prisma.season.findUnique({ where: { id }, include: { episodes: true } });
  }

  @Logged()
  async delete(id: string): Promise<Season> {
    return new Season(await this.prisma.season.delete({ where: { id } }), BASE_LOCALE);
  }

  @Logged()
  async listTranslations(seasonId: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    const rows = await this.prisma.seasonTranslation.findMany({
      where: { seasonId },
      orderBy: { locale: "asc" },
      select: { locale: true, name: true, description: true },
    });
    return rows as TranslationView<NameDescriptionTranslation>[];
  }

  @Logged()
  async upsertTranslation(
    seasonId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    const row = await this.prisma.seasonTranslation.upsert({
      where: { seasonId_locale: { seasonId, locale } },
      create: { seasonId, locale, name: data.name, description: data.description },
      update: { name: data.name, description: data.description },
      select: { locale: true, name: true, description: true },
    });
    return row as TranslationView<NameDescriptionTranslation>;
  }

  @Logged()
  async removeTranslation(seasonId: string, locale: TranslationLocale): Promise<void> {
    await this.prisma.seasonTranslation.deleteMany({ where: { seasonId, locale } });
  }
}
