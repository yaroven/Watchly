import { Injectable } from "@nestjs/common";
import { Locale, TranslationLocale } from "../../../common/locale.const";
import { Filter, Sorting } from "../../../common/pagination/pagination.types";
import { NameDescriptionTranslation, TranslationView } from "../../../common/translation.types";
import { Logged } from "../../../decorators/logged.decorator";
import { EpisodeService } from "../../../services/episode/episode.service";
import { EpisodeInput, EpisodeUpdate, EpisodeView } from "../../../services/episode/episode.types";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoTranscodeScheduler } from "../../../services/queues/video-transcoder/video-transcode-scheduler.service";
import { MultipartUploadPart } from "../../../services/s3/multipart.constants";
import { VideoService } from "../../../services/video/video.service";

@Injectable()
export class EpisodesService {
  constructor(
    private readonly episodeService: EpisodeService,
    private readonly videoService: VideoService,
    private readonly transcodes: VideoTranscodeScheduler,
  ) {}

  @Logged()
  async create(data: EpisodeInput): Promise<EpisodeView> {
    return this.episodeService.create(data);
  }

  @Logged()
  async findAll(locale: Locale, filters?: Filter[], sort?: Sorting): Promise<EpisodeView[]> {
    return this.episodeService.findAll(locale, filters, sort);
  }

  @Logged()
  async findOne(id: string, locale: Locale): Promise<EpisodeView | null> {
    return this.episodeService.findOne(id, locale);
  }

  @Logged()
  async update(id: string, data: EpisodeUpdate): Promise<EpisodeView> {
    return this.episodeService.update(id, data);
  }

  @Logged()
  async delete(id: string): Promise<EpisodeView> {
    const { view, stored } = await this.episodeService.delete(id);

    await this.videoService.removeEpisodeVideo(stored);

    return view;
  }

  @Logged()
  async getStreamUrl(id: string): Promise<{ url: string }> {
    return this.videoService.getPlaybackUrl(await this.episodeService.locate(id));
  }

  @Logged()
  async startUpload(id: string, fileSize: number) {
    return this.videoService.startUpload(id, fileSize, VideoType.EPISODE);
  }

  @Logged()
  async completeUpload(id: string, uploadId: string, parts: MultipartUploadPart[]): Promise<void> {
    const rawKey = await this.videoService.completeUpload(id, uploadId, parts, VideoType.EPISODE);
    await this.transcodes.schedule({ id, type: VideoType.EPISODE, rawKey });
  }

  @Logged()
  async abortUpload(id: string, uploadId: string): Promise<void> {
    await this.videoService.abortUpload(id, uploadId, VideoType.EPISODE);
  }

  @Logged()
  async scheduleTranscode(id: string): Promise<void> {
    const rawKey = await this.videoService.locateRaw(id, VideoType.EPISODE);
    await this.transcodes.schedule({ id, type: VideoType.EPISODE, rawKey });
  }

  @Logged()
  async listTranslations(id: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.episodeService.listTranslations(id);
  }

  @Logged()
  async upsertTranslation(
    id: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.episodeService.upsertTranslation(id, locale, data);
  }

  @Logged()
  async removeTranslation(id: string, locale: TranslationLocale): Promise<void> {
    return this.episodeService.removeTranslation(id, locale);
  }
}
