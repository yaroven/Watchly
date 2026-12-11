import { RegisterQueueOptions } from "@nestjs/bullmq";
import { DEFAULT_JOB_OPTIONS } from "../utils/job-queue.const";

export const S3_CLEANUP_QUEUE_NAME = "s3-cleanup";

export const S3_CLEANUP_JOB_NAME = "cleanup-s3";

export const S3_CLEANUP_QUEUE_OPTIONS: RegisterQueueOptions = {
  name: S3_CLEANUP_QUEUE_NAME,
  defaultJobOptions: { ...DEFAULT_JOB_OPTIONS, priority: 1 },
};
