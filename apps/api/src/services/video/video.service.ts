import { Injectable, NotFoundException } from "@nestjs/common";
import { TranscodingStatus } from "@prisma/client";
import { settleAll } from "../../common/utils/settle-all-or-throw.util";
import { Logged } from "../../decorators/logged.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { TranscodeAbortedError } from "../queues/video-transcoder/utils/transcode-aborted.error";
import { VideoTranscodeScheduler } from "../queues/video-transcoder/video-transcode-scheduler.service";
import BucketType from "../s3/enums/bucket-type.enum";
import { MultipartUploadPart } from "../s3/multipart.constants";
import {
  buildSeasonVideoPrefix,
  buildVideoManifestKey,
  buildVideoPrefix,
  VideoLocation,
} from "../s3/processed-key";
import { S3Service } from "../s3/s3.service";
import { rawVideoKey } from "./utils/raw-video-key.util";
import { toVideoTranscodingProgressView } from "./video.mapper";
import {
  EpisodeVideoOwner,
  SeasonVideoOwner,
  TitleVideoOwner,
  VideoTranscodingProgressView,
} from "./video.types";

@Injectable()
export class VideoService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly scheduler: VideoTranscodeScheduler,
    private readonly prisma: PrismaService,
  ) {}

  private readonly existsCheckers: Record<VideoType, (id: string) => Promise<boolean>> = {
    [VideoType.EPISODE]: async (id) =>
      !!(await this.prisma.episode.findUnique({ where: { id }, select: { id: true } })),
    [VideoType.MOVIE]: async (id) =>
      !!(await this.prisma.title.findUnique({ where: { id }, select: { id: true } })),
  };

  @Logged()
  async startUpload(id: string, fileSize: number, type: VideoType) {
    return this.s3Service.startMultipartUpload(rawVideoKey(id, type), BucketType.RAW, fileSize);
  }

  @Logged()
  async completeUpload(
    id: string,
    uploadId: string,
    parts: MultipartUploadPart[],
    type: VideoType,
  ): Promise<string> {
    const rawKey = rawVideoKey(id, type);

    await this.s3Service.completeMultipartUpload(rawKey, BucketType.RAW, uploadId, parts);

    return rawKey;
  }

  @Logged()
  async abortUpload(id: string, uploadId: string, type: VideoType): Promise<void> {
    await this.s3Service.abortMultipartUpload(rawVideoKey(id, type), BucketType.RAW, uploadId);
  }

  @Logged()
  async locateRaw(id: string, type: VideoType): Promise<string> {
    const key = rawVideoKey(id, type);
    if (await this.s3Service.objectExists(key, BucketType.RAW)) return key;

    return (await this.s3Service.objectExists(id, BucketType.RAW)) ? id : key;
  }

  @Logged()
  async getPlaybackUrl(location: VideoLocation): Promise<{ url: string }> {
    const key = buildVideoManifestKey(location);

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
          this.s3Service.deleteFolder(
            buildVideoPrefix({ type: VideoType.MOVIE, titleId: title.id }),
            BucketType.PROCESSED,
          ),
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
          this.s3Service.deleteFolder(
            buildSeasonVideoPrefix(season.titleId, season.id),
            BucketType.PROCESSED,
          ),
        ...season.episodes.map((episode) => () => this.removeRaw(episode.id, VideoType.EPISODE)),
      ],
      (run) => run(),
    );
  }

  @Logged()
  async removeEpisodeVideo({ id, seasonId, titleId }: EpisodeVideoOwner): Promise<void> {
    await settleAll(
      [
        () => this.removeRaw(id, VideoType.EPISODE),
        () =>
          this.s3Service.deleteFolder(
            buildVideoPrefix({ type: VideoType.EPISODE, titleId, seasonId, episodeId: id }),
            BucketType.PROCESSED,
          ),
      ],
      (run) => run(),
    );
  }

  @Logged({ completedLevel: "debug" })
  async exists(id: string, type: VideoType): Promise<boolean> {
    return this.existsCheckers[type](id);
  }

  @Logged({ completedLevel: "debug", failedLevel: "warn" })
  async ensureExists(id: string, type: VideoType): Promise<void> {
    if (!(await this.exists(id, type)))
      throw new TranscodeAbortedError(`Entity ${id} was deleted during transcoding`);
  }

  @Logged()
  async updateStatus(id: string, type: VideoType, status: TranscodingStatus): Promise<void> {
    const data = { transcodingStatus: status };

    if (type === VideoType.EPISODE) {
      const episode = await this.prisma.episode.findUnique({
        where: { id },
        select: { season: { select: { titleId: true } } },
      });

      if (!episode) return;

      await this.prisma.$transaction([
        this.prisma.episode.updateMany({ where: { id }, data }),
        this.prisma.title.updateMany({ where: { id: episode.season.titleId }, data }),
      ]);
    } else {
      await this.prisma.title.updateMany({ where: { id }, data });
    }
  }

  @Logged({ completedLevel: "debug" })
  async updateProgress(id: string, type: VideoType, progress: number): Promise<void> {
    if (!(await this.exists(id, type))) return;

    const where = type === VideoType.EPISODE ? { episodeId: id } : { titleId: id };

    await this.prisma.videoTranscodingProgress.upsert({
      where,
      update: { progressPercentage: progress },
      create: { ...where, progressPercentage: progress },
    });
  }

  @Logged()
  async getProgress(id: string, type: VideoType): Promise<VideoTranscodingProgressView | null> {
    const where = type === VideoType.EPISODE ? { episodeId: id } : { titleId: id };
    const progress = await this.prisma.videoTranscodingProgress.findUnique({ where });

    return progress ? toVideoTranscodingProgressView(progress) : null;
  }

  @Logged()
  private async removeRaw(id: string, type: VideoType): Promise<void> {
    await settleAll(
      [
        () => this.scheduler.cancelScheduled(id, type),
        () => this.s3Service.deleteObject(rawVideoKey(id, type), BucketType.RAW),
        () => this.s3Service.deleteObject(id, BucketType.RAW),
      ],
      (run) => run(),
    );
  }
}
