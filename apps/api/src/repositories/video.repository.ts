import { Injectable } from "@nestjs/common";
import { TranscodingStatus } from "@prisma/client";
import { Logged } from "../decorators/logged.decorator";
import { VideoTranscodingProgress } from "../models/video-transcoding-progress.model";
import { PrismaService } from "../services/prisma/prisma.service";
import { VideoType } from "../services/queues/video-transcoder/enums/video-type.enum";
import type { EpisodeVideoOwner } from "../services/video/video.types";

const ownerOf = (id: string, type: VideoType) =>
  type === VideoType.EPISODE ? { episodeId: id } : { titleId: id };

@Injectable()
export class VideoRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged({ completedLevel: "debug" })
  async exists(id: string, type: VideoType): Promise<boolean> {
    const row =
      type === VideoType.EPISODE
        ? await this.prisma.episode.findUnique({ where: { id }, select: { id: true } })
        : await this.prisma.title.findUnique({ where: { id }, select: { id: true } });

    return row !== null;
  }

  @Logged()
  async findEpisodeOwner(id: string): Promise<EpisodeVideoOwner | null> {
    return this.prisma.episode.findUnique({
      where: { id },
      select: { id: true, seasonId: true, season: { select: { titleId: true } } },
    });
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
  async upsertProgress(id: string, type: VideoType, progress: number): Promise<void> {
    const where = ownerOf(id, type);

    await this.prisma.videoTranscodingProgress.upsert({
      where,
      update: { progressPercentage: progress },
      create: { ...where, progressPercentage: progress },
    });
  }

  @Logged()
  async findProgress(id: string, type: VideoType): Promise<VideoTranscodingProgress | null> {
    const progress = await this.prisma.videoTranscodingProgress.findUnique({
      where: ownerOf(id, type),
    });

    return progress ? new VideoTranscodingProgress(progress) : null;
  }
}
