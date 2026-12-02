import { Injectable } from "@nestjs/common";
import { Locale, TranslationLocale } from "../../../common/locale.const";
import { Filter, PageQuery, Sorting } from "../../../common/pagination/pagination.types";
import { NameDescriptionTranslation, TranslationView } from "../../../common/translation.types";
import { PublicUrl, withPublicUrl } from "../../../common/utils/public-url.util";
import { settleAll } from "../../../common/utils/settle-all-or-throw.util";
import { Logged } from "../../../decorators/logged.decorator";
import { ImageService } from "../../../services/image/image.service";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoTranscodeScheduler } from "../../../services/queues/video-transcoder/video-transcode-scheduler.service";
import { MultipartUploadPart } from "../../../services/s3/multipart.constants";
import { TitleEngagementService } from "../../../services/title/title-engagement.service";
import {
  TitleEngagementView,
  ViewerTitleEngagementView,
} from "../../../services/title/title-engagement.types";
import { TitleService } from "../../../services/title/title.service";
import { TitleInput, TitleView } from "../../../services/title/title.types";
import { VideoService } from "../../../services/video/video.service";

export type TitleResponseView<V = ViewerTitleEngagementView> = PublicUrl<
  TitleView<V>,
  "posterKey",
  "posterUrl"
>;

@Injectable()
export class TitlesService {
  constructor(
    private readonly titleService: TitleService,
    private readonly engagementService: TitleEngagementService,
    private readonly videoService: VideoService,
    private readonly transcodes: VideoTranscodeScheduler,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(title: TitleView): TitleResponseView {
    return withPublicUrl(title, "posterKey", "posterUrl", (key) =>
      this.imageService.toPublicUrl(key),
    );
  }

  @Logged()
  async create(data: TitleInput): Promise<TitleResponseView> {
    return this.toResponse(await this.titleService.create(data));
  }

  @Logged()
  async delete(id: string): Promise<TitleResponseView> {
    const { view, stored } = await this.titleService.delete(id);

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

    return this.toResponse(view);
  }

  @Logged()
  async getEngagement(id: string, viewerId: string | null): Promise<TitleEngagementView> {
    return this.engagementService.getEngagement(id, viewerId);
  }

  @Logged()
  async rate(id: string, userId: string, score: number): Promise<TitleEngagementView> {
    return this.engagementService.rate(id, userId, score);
  }

  @Logged()
  async removeRating(id: string, userId: string): Promise<TitleEngagementView> {
    return this.engagementService.removeRating(id, userId);
  }

  @Logged()
  async startUpload(id: string, fileSize: number) {
    return this.videoService.startUpload(id, fileSize, VideoType.MOVIE);
  }

  @Logged()
  async completeUpload(id: string, uploadId: string, parts: MultipartUploadPart[]): Promise<void> {
    const rawKey = await this.videoService.completeUpload(id, uploadId, parts, VideoType.MOVIE);
    await this.transcodes.schedule({ id, type: VideoType.MOVIE, rawKey });
  }

  @Logged()
  async abortUpload(id: string, uploadId: string): Promise<void> {
    await this.videoService.abortUpload(id, uploadId, VideoType.MOVIE);
  }

  @Logged()
  async scheduleTranscode(id: string): Promise<void> {
    const rawKey = await this.videoService.locateRaw(id, VideoType.MOVIE);
    await this.transcodes.schedule({ id, type: VideoType.MOVIE, rawKey });
  }

  @Logged()
  async getPlaybackUrl(id: string): Promise<{ url: string }> {
    return this.videoService.getPlaybackUrl({ type: VideoType.MOVIE, titleId: id });
  }

  @Logged()
  async findAll(
    query: PageQuery,
    locale: Locale,
    sort?: Sorting,
    filters?: Filter[],
    viewerId?: string,
  ): Promise<{ items: TitleResponseView[]; totalCount: number }> {
    const { items, totalCount } = await this.titleService.findAll(
      query,
      locale,
      sort,
      filters,
      viewerId,
    );
    return { items: items.map((title) => this.toResponse(title)), totalCount };
  }

  @Logged()
  async findOne(id: string, locale: Locale, viewerId?: string): Promise<TitleResponseView | null> {
    const title = await this.titleService.findOne(id, locale, viewerId);
    return title && this.toResponse(title);
  }

  @Logged()
  async update(id: string, data: TitleInput, viewerId?: string): Promise<TitleResponseView> {
    return this.toResponse(await this.titleService.update(id, data, viewerId));
  }

  @Logged()
  async listTranslations(id: string): Promise<TranslationView<NameDescriptionTranslation>[]> {
    return this.titleService.listTranslations(id);
  }

  @Logged()
  async upsertTranslation(
    id: string,
    locale: TranslationLocale,
    data: NameDescriptionTranslation,
  ): Promise<TranslationView<NameDescriptionTranslation>> {
    return this.titleService.upsertTranslation(id, locale, data);
  }

  @Logged()
  async removeTranslation(id: string, locale: TranslationLocale): Promise<void> {
    return this.titleService.removeTranslation(id, locale);
  }
}
