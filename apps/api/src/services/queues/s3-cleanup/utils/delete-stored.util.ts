import { S3Service } from "@services/s3/s3.service";
import { S3CleanupJob } from "../s3-cleanup.types";

export const deleteStored = async (s3: S3Service, job: S3CleanupJob): Promise<void> => {
  if ("prefix" in job) {
    await s3.deleteFolder(job.prefix, job.bucket);
    return;
  }

  await s3.deleteObject(job.key, job.bucket);
};
