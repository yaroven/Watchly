import { JobContext } from "@decorators/job-context.decorator";
import { Logged } from "@decorators/logged.decorator";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { S3Service } from "@services/s3/s3.service";
import { Job } from "bullmq";
import { S3_CLEANUP_QUEUE_NAME } from "./s3-cleanup-queue.options";
import { S3CleanupJob } from "./s3-cleanup.types";
import { deleteStored } from "./utils/delete-stored.util";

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
    await deleteStored(this.s3Service, job.data);
  }
}
