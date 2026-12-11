import { VideoTranscodingProgress as PrismaVideoTranscodingProgress } from "@prisma/client";

export class VideoTranscodingProgress {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly progressPercentage: number;
  readonly titleId: string | null;
  readonly episodeId: string | null;

  constructor(row: PrismaVideoTranscodingProgress) {
    this.id = row.id;
    this.createdAt = row.createdAt;
    this.updatedAt = row.updatedAt;
    this.progressPercentage = row.progressPercentage;
    this.titleId = row.titleId;
    this.episodeId = row.episodeId;
  }
}
