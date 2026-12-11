import { BASE_LOCALE, Locale, TranslationLocale } from "@common/i18n/locale.const";
import { NameDescriptionTranslation, TranslationView } from "@common/i18n/translation.types";
import { Filter, Sorting } from "@common/pagination/pagination.types";
import assertReferenced from "@common/utils/assert-referenced.util";
import { Logged } from "@decorators/logged.decorator";
import { Episode } from "@models/episode.model";
import { Injectable, NotFoundException } from "@nestjs/common";
import { EpisodeRepository } from "@repositories/episode.repository";
import { VideoLocation } from "../s3/video-location";
import { SeasonService } from "../season/season.service";
import { VideoService } from "../video/video.service";
import { EpisodeInput, EpisodeUpdate } from "./episode.types";

@Injectable()
export class EpisodeService {
  constructor(
    private readonly episodes: EpisodeRepository,
    private readonly seasonService: SeasonService,
    private readonly videoService: VideoService,
  ) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    return this.episodes.exists(id);
  }

  @Logged()
  async create(data: EpisodeInput): Promise<Episode> {
    assertReferenced(await this.seasonService.findMissing([data.seasonId]), "Season");

    return this.episodes.create(data);
  }

  @Logged()
  async findAll(locale: Locale, filters?: Filter[], sort?: Sorting): Promise<Episode[]> {
    return this.episodes.findAll(locale, filters, sort);
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<Episode | null> {
    return this.episodes.findOne(id, locale);
  }

  @Logged()
  async update(id: string, data: EpisodeUpdate): Promise<Episode> {
    if (!(await this.episodes.findOne(id, BASE_LOCALE))) {
      throw new NotFoundException(`Episode with id ${id} not found`);
    }

    return this.episodes.update(id, data);
  }

  @Logged()
  async delete(id: string): Promise<Episode> {
    const stored = await this.episodes.findOneDetailed(id);
    if (!stored) throw new NotFoundException(`Episode with id ${id} not found`);

    const deleted = await this.episodes.delete(id);

    await this.videoService.removeEpisodeVideo(stored);

    return deleted;
  }

  @Logged()
  async locate(id: string): Promise<VideoLocation> {
    const episode = await this.episodes.findOneDetailed(id);
    if (!episode) throw new NotFoundException(`Episode with id ${id} not found`);

    return VideoLocation.ofEpisode(episode);
  }

  @Logged()
  async listTranslations(
    episodeId: string,
  ): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.episodes.listTranslations(episodeId);
  }

  @Logged()
  async upsertTranslation(
    episodeId: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.episodes.upsertTranslation(episodeId, locale, data);
  }

  @Logged()
  async removeTranslation(episodeId: string, locale: TranslationLocale): Promise<void> {
    return this.episodes.removeTranslation(episodeId, locale);
  }
}
