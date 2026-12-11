import { JobContext } from "@decorators/job-context.decorator";
import { Logged } from "@decorators/logged.decorator";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { S3_CLEANUP_QUEUE_NAME } from "@services/queues/s3-cleanup/s3-cleanup-queue.options";
import { S3CleanupJob } from "@services/queues/s3-cleanup/s3-cleanup.types";
import { S3Service } from "@services/s3/s3.service";
import { Job } from "bullmq";

@Processor(S3_CLEANUP_QUEUE_NAME, {
  concurrency: Number(process.env.S3_CLEANUP_CONCURRENCY) || 2,
})
@Injectable()
export class S3CleanupProcessor extends WorkerHost {
  constructor(private readonly s3Service: S3Service) {
    super();
  }

  @JobContext()
  @Logged()
  async process(job: Job<S3CleanupJob>) {
    const { data } = job;

    if ("prefix" in data) {
      await this.s3Service.deleteFolder(data.prefix, data.bucket);
      return;
    }

    await this.s3Service.deleteObject(data.key, data.bucket);
  }
}
