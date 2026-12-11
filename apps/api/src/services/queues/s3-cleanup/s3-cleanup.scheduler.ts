import { Logged } from "@decorators/logged.decorator";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { RedisUnavailableError, throughRedis } from "@services/redis/redis.error";
import { S3Service } from "@services/s3/s3.service";
import { Queue } from "bullmq";
import { cleanupJobName, S3_CLEANUP_QUEUE_NAME } from "./s3-cleanup-queue.options";
import { S3CleanupJob } from "./s3-cleanup.types";
import { deleteStored } from "./utils/delete-stored.util";

const warnWhenRedisIsDown = (error: unknown) =>
  error instanceof RedisUnavailableError ? "warn" : "error";

@Injectable()
export class S3CleanupScheduler {
  constructor(
    @InjectQueue(S3_CLEANUP_QUEUE_NAME) private readonly queue: Queue<S3CleanupJob>,
    private readonly s3Service: S3Service,
  ) {}

  @Logged()
  async schedule(job: S3CleanupJob): Promise<void> {
    try {
      await this.enqueue(job);
    } catch (error) {
      if (!(error instanceof RedisUnavailableError)) throw error;

      await this.deleteNow(job);
    }
  }

  @Logged({ failedLevel: warnWhenRedisIsDown })
  private async enqueue(job: S3CleanupJob): Promise<void> {
    await throughRedis("schedule a storage cleanup", () =>
      this.queue.add(cleanupJobName(job), job, { jobId: this.jobId(job) }),
    );
  }

  @Logged()
  private async deleteNow(job: S3CleanupJob): Promise<void> {
    await deleteStored(this.s3Service, job);
  }

  private jobId(job: S3CleanupJob): string {
    return "prefix" in job
      ? `s3-cleanup-${job.bucket}-prefix-${job.prefix}`
      : `s3-cleanup-${job.bucket}-${job.key}`;
  }
}
