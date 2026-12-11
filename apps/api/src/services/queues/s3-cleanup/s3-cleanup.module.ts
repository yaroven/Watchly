import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { S3_CLEANUP_QUEUE_OPTIONS } from "@services/queues/s3-cleanup/s3-cleanup-queue.options";
import { S3CleanupScheduler } from "@services/queues/s3-cleanup/s3-cleanup-scheduler.service";

@Module({
  imports: [BullModule.registerQueue(S3_CLEANUP_QUEUE_OPTIONS)],
  providers: [S3CleanupScheduler],
  exports: [S3CleanupScheduler, BullModule],
})
export class S3CleanupModule {}
