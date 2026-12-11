import { RegisterQueueOptions } from "@nestjs/bullmq";
import { DEFAULT_JOB_OPTIONS } from "../utils/job-queue.const";
import { S3CleanupJob } from "./s3-cleanup.types";

export const S3_CLEANUP_QUEUE_NAME = "s3-cleanup";

export const DELETE_OBJECT_JOB_NAME = "delete-object";

export const DELETE_PREFIX_JOB_NAME = "delete-prefix";

export const cleanupJobName = (job: S3CleanupJob): string =>
  "prefix" in job ? DELETE_PREFIX_JOB_NAME : DELETE_OBJECT_JOB_NAME;

export const S3_CLEANUP_QUEUE_OPTIONS: RegisterQueueOptions = {
  name: S3_CLEANUP_QUEUE_NAME,
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
};
