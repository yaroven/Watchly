import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { S3Module } from "@services/s3/s3.module";
import { S3_CLEANUP_QUEUE_OPTIONS } from "./s3-cleanup-queue.options";
import { S3CleanupScheduler } from "./s3-cleanup.scheduler";

@Module({
  imports: [BullModule.registerQueue(S3_CLEANUP_QUEUE_OPTIONS), S3Module],
  providers: [S3CleanupScheduler],
  exports: [S3CleanupScheduler, BullModule],
})
export class S3CleanupModule {}
