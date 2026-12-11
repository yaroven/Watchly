import { Module } from "@nestjs/common";
import { VideoRepository } from "@repositories/video.repository";
import { S3CleanupModule } from "@services/queues/s3-cleanup/s3-cleanup.module";
import { PrismaModule } from "../prisma/prisma.module";
import { VideoTranscoderModule } from "../queues/video-transcoder/video-transcoder.module";
import { S3Module } from "../s3/s3.module";
import { VideoService } from "./video.service";

@Module({
  imports: [S3Module, PrismaModule, VideoTranscoderModule, S3CleanupModule],
  providers: [VideoRepository, VideoService],
  exports: [VideoService],
})
export class VideoModule {}
