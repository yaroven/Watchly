import BucketType from "@services/s3/enums/bucket-type.enum";

export type S3CleanupJob =
  { bucket: BucketType; key: string } | { bucket: BucketType; prefix: string };
