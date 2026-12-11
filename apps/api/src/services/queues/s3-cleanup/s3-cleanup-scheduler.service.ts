import { Logged } from "@decorators/logged.decorator";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import {
  S3_CLEANUP_JOB_NAME,
  S3_CLEANUP_QUEUE_NAME,
} from "@services/queues/s3-cleanup/s3-cleanup-queue.options";
import { S3CleanupJob } from "@services/queues/s3-cleanup/s3-cleanup.types";
import { Queue } from "bullmq";

@Injectable()
export class S3CleanupScheduler {
  constructor(@InjectQueue(S3_CLEANUP_QUEUE_NAME) private readonly queue: Queue) {}

  private jobId(job: S3CleanupJob): string {
    return "prefix" in job
      ? `s3-cleanup-${job.bucket}-prefix-${job.prefix}`
      : `s3-cleanup-${job.bucket}-${job.key}`;
  }

  @Logged()
  async schedule(payload: S3CleanupJob): Promise<void> {
    await this.queue.add(S3_CLEANUP_JOB_NAME, payload, { jobId: this.jobId(payload) });
  }
}
