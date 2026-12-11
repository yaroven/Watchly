import { settleAll } from "@common/utils/settle-all.util";
import { Logged } from "@decorators/logged.decorator";
import { VideoTranscodingProgress } from "@models/video-transcoding-progress.model";
import { Injectable, NotFoundException } from "@nestjs/common";
import { TranscodingStatus } from "@prisma/client";
import { VideoRepository } from "@repositories/video.repository";
import { RawKey } from "@services/s3/raw-key";
import { S3CleanupScheduler } from "../queues/s3-cleanup/s3-cleanup-scheduler.service";
import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { TranscodeAbortedError } from "../queues/video-transcoder/utils/transcode-aborted.error";
import { VideoTranscodeScheduler } from "../queues/video-transcoder/video-transcode-scheduler.service";
import BucketType from "../s3/enums/bucket-type.enum";
import { MultipartUploadPart } from "../s3/multipart.constants";
import { S3Service } from "../s3/s3.service";
import { VideoLocation } from "../s3/video-location";
import { EpisodeVideoOwner, SeasonVideoOwner, TitleVideoOwner } from "./video.types";

@Injectable()
export class VideoService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly scheduler: VideoTranscodeScheduler,
    private readonly cleanup: S3CleanupScheduler,
    private readonly videos: VideoRepository,
  ) {}

  @Logged()
  async startUpload(id: string, fileSize: number, type: VideoType) {
    return this.s3Service.startMultipartUpload(
      RawKey.ofVideo(id, type).toString(),
      BucketType.RAW,
      fileSize,
    );
  }

  @Logged()
  async completeUpload(
    id: string,
    uploadId: string,
    parts: MultipartUploadPart[],
    type: VideoType,
  ): Promise<string> {
    const rawKey = RawKey.ofVideo(id, type).toString();

    await this.s3Service.completeMultipartUpload(rawKey, BucketType.RAW, uploadId, parts);

    return rawKey;
  }

  @Logged()
  async abortUpload(id: string, uploadId: string, type: VideoType): Promise<void> {
    await this.s3Service.abortMultipartUpload(
      RawKey.ofVideo(id, type).toString(),
      BucketType.RAW,
      uploadId,
    );
  }

  locateRaw(id: string, type: VideoType): string {
    return RawKey.ofVideo(id, type).toString();
  }

  @Logged()
  async getPlaybackUrl(location: VideoLocation): Promise<{ url: string }> {
    const key = location.manifestKey;

    if (!(await this.s3Service.objectExists(key, BucketType.PROCESSED))) {
      throw new NotFoundException("This title has no playable media yet");
    }

    return { url: await this.s3Service.getReadPresignedUrl(key, BucketType.PROCESSED) };
  }

  @Logged()
  async removeTitleVideos(title: TitleVideoOwner): Promise<void> {
    await settleAll(
      [
        () => this.removeRaw(title.id, VideoType.MOVIE),
        () =>
          this.cleanup.schedule({
            bucket: BucketType.PROCESSED,
            prefix: VideoLocation.movie(title.id).prefix,
          }),
        ...title.seasons.flatMap((season) =>
          season.episodes.map((episode) => () => this.removeRaw(episode.id, VideoType.EPISODE)),
        ),
      ],
      (run) => run(),
    );
  }

  @Logged()
  async removeSeasonVideos(season: SeasonVideoOwner): Promise<void> {
    await settleAll(
      [
        () =>
          this.cleanup.schedule({
            bucket: BucketType.PROCESSED,
            prefix: VideoLocation.seasonPrefix(season.titleId, season.id),
          }),
        ...season.episodes.map((episode) => () => this.removeRaw(episode.id, VideoType.EPISODE)),
      ],
      (run) => run(),
    );
  }

  @Logged()
  async removeEpisodeVideo(episode: EpisodeVideoOwner): Promise<void> {
    await settleAll(
      [
        () => this.removeRaw(episode.id, VideoType.EPISODE),
        () =>
          this.cleanup.schedule({
            bucket: BucketType.PROCESSED,
            prefix: VideoLocation.ofEpisode(episode).prefix,
          }),
      ],
      (run) => run(),
    );
  }

  @Logged({ completedLevel: "debug" })
  async exists(id: string, type: VideoType): Promise<boolean> {
    return this.videos.exists(id, type);
  }

  @Logged({ completedLevel: "debug", failedLevel: "warn" })
  async ensureExists(id: string, type: VideoType): Promise<void> {
    if (!(await this.exists(id, type)))
      throw new TranscodeAbortedError(`Entity ${id} was deleted during transcoding`);
  }

  @Logged()
  async updateStatus(id: string, type: VideoType, status: TranscodingStatus): Promise<void> {
    if (type !== VideoType.EPISODE) {
      await this.videos.setStatus({ titleId: id }, status);
      return;
    }

    const episode = await this.videos.findEpisodeOwner(id);
    if (!episode) return;

    await this.videos.setStatus({ titleId: episode.season.titleId, episodeId: id }, status);
  }

  @Logged({ completedLevel: "debug" })
  async updateProgress(id: string, type: VideoType, progress: number): Promise<void> {
    if (!(await this.videos.exists(id, type))) return;

    await this.videos.upsertProgress(id, type, progress);
  }

  @Logged()
  async getProgress(id: string, type: VideoType): Promise<VideoTranscodingProgress | null> {
    return this.videos.findProgress(id, type);
  }

  @Logged()
  async locate(id: string, type: VideoType): Promise<VideoLocation> {
    if (type !== VideoType.EPISODE) return VideoLocation.movie(id);

    const episode = await this.videos.findEpisodeOwner(id);
    if (!episode) throw new NotFoundException(`Episode with id ${id} not found`);

    return VideoLocation.ofEpisode(episode);
  }

  @Logged()
  private async removeRaw(id: string, type: VideoType): Promise<void> {
    await settleAll(
      [
        () => this.scheduler.cancelScheduled(id, type),
        () =>
          this.cleanup.schedule({
            bucket: BucketType.RAW,
            key: RawKey.ofVideo(id, type).toString(),
          }),
      ],
      (run) => run(),
    );
  }
}
