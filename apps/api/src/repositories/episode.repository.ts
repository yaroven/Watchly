import { BASE_LOCALE, Locale, TranslationLocale } from "@common/locale.const";
import { Filter, Sorting } from "@common/pagination/pagination.types";
import { NameDescriptionTranslation, TranslationView } from "@common/translation.types";
import { isPrismaError } from "@common/utils/prisma-error.util";
import { Logged } from "@decorators/logged.decorator";
import { Episode } from "@models/episode.model";
import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { EpisodeInput, EpisodeUpdate, EpisodeWithPath } from "@services/episode/episode.types";
import { PrismaService } from "@services/prisma/prisma.service";
import episodeQuery from "./queries/episode.query";
import { buildOrderBy, buildWhere } from "./queries/pagination.query";
import { translationsQuery } from "./queries/translations.query";

@Injectable()
export class EpisodeRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const row = await this.prisma.episode.findUnique({ where: { id }, select: { id: true } });
    return row !== null;
  }

  @Logged()
  async create(data: EpisodeInput): Promise<Episode> {
    try {
      const episode = await this.prisma.episode.create({ data });
      return new Episode(episode, BASE_LOCALE);
    } catch (error) {
      if (isPrismaError(error, "P2002")) {
        throw new BadRequestException(
          `Episode with number ${data.number} already exists in this season`,
        );
      }
      throw error;
    }
  }

  @Logged()
  async findAll(locale: Locale, filters: Filter[] = [], sort?: Sorting): Promise<Episode[]> {
    const where = buildWhere(filters) as Prisma.EpisodeWhereInput;
    const orderBy = (buildOrderBy(sort) ?? {
      number: "asc",
    }) as Prisma.EpisodeOrderByWithRelationInput;

    const episodes = await this.prisma.episode.findMany({
      where,
      orderBy,
      ...translationsQuery(locale),
    });
    return episodes.map((episode) => new Episode(episode, locale));
  }

  @Logged()
  async findOneDetailed(id: string): Promise<EpisodeWithPath | null> {
    return this.prisma.episode.findUnique({
      where: { id },
      include: episodeQuery.detailed(),
    });
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Episode | null> {
    const episode = await this.prisma.episode.findUnique({
      where: { id },
      ...translationsQuery(locale),
    });
    return episode ? new Episode(episode, locale) : null;
  }

  @Logged()
  async update(id: string, data: EpisodeUpdate): Promise<Episode> {
    try {
      const updated = await this.prisma.episode.update({ where: { id }, data });
      return new Episode(updated, BASE_LOCALE);
    } catch (error) {
      if (isPrismaError(error, "P2002")) {
        throw new BadRequestException(
          `Episode with number ${data.number} already exists in this season`,
        );
      }
      throw error;
    }
  }

  @Logged()
  async delete(id: string): Promise<Episode> {
    return new Episode(await this.prisma.episode.delete({ where: { id } }), BASE_LOCALE);
  }

  @Logged()
  async listTranslations(
    episodeId: string,
  ): Promise<TranslationView<NameDescriptionTranslation>[]> {
    const rows = await this.prisma.episodeTranslation.findMany({
      where: { episodeId },
      orderBy: { locale: "asc" },
      select: { locale: true, name: true, description: true },
    });
    return rows as TranslationView<NameDescriptionTranslation>[];
  }

  @Logged()
  async upsertTranslation(
    episodeId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    const row = await this.prisma.episodeTranslation.upsert({
      where: { episodeId_locale: { episodeId, locale } },
      create: { episodeId, locale, name: data.name, description: data.description },
      update: { name: data.name, description: data.description },
      select: { locale: true, name: true, description: true },
    });
    return row as TranslationView<NameDescriptionTranslation>;
  }

  @Logged()
  async removeTranslation(episodeId: string, locale: TranslationLocale): Promise<void> {
    await this.prisma.episodeTranslation.deleteMany({ where: { episodeId, locale } });
  }
}
