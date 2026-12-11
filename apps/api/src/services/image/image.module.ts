import { Module } from "@nestjs/common";
import { ImageRepository } from "@repositories/image.repository";
import { S3CleanupModule } from "@services/queues/s3-cleanup/s3-cleanup.module";
import { PrismaModule } from "../prisma/prisma.module";
import { S3Module } from "../s3/s3.module";
import { ImageService } from "./image.service";

@Module({
  imports: [S3Module, PrismaModule, S3CleanupModule],
  providers: [ImageRepository, ImageService],
  exports: [ImageService],
})
export class ImageModule {}
