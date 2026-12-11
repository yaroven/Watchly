import { Test } from "@nestjs/testing";
import BucketType from "@services/s3/enums/bucket-type.enum";
import { S3Service } from "@services/s3/s3.service";
import { Job } from "bullmq";
import { S3CleanupProcessor } from "./s3-cleanup.processor";
import { S3CleanupJob } from "./s3-cleanup.types";

describe("S3CleanupProcessor", () => {
  let processor: S3CleanupProcessor;
  let s3: { deleteObject: jest.Mock; deleteFolder: jest.Mock };

  const job = (data: S3CleanupJob) =>
    ({ id: "job-1", name: "delete-object", data }) as Job<S3CleanupJob>;

  beforeEach(async () => {
    s3 = {
      deleteObject: jest.fn().mockResolvedValue(undefined),
      deleteFolder: jest.fn().mockResolvedValue(3),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [S3CleanupProcessor, { provide: S3Service, useValue: s3 }],
    }).compile();

    processor = moduleRef.get(S3CleanupProcessor);
  });

  it("should delete the one object a key names, in the bucket the job names", async () => {
    await processor.process(job({ bucket: BucketType.RAW, key: "episode-video/ep-1" }));

    expect(s3.deleteObject).toHaveBeenCalledWith("episode-video/ep-1", BucketType.RAW);
    expect(s3.deleteFolder).not.toHaveBeenCalled();
  });

  it("should delete everything under a prefix", async () => {
    await processor.process(job({ bucket: BucketType.PROCESSED, prefix: "videos/t-1/" }));

    expect(s3.deleteFolder).toHaveBeenCalledWith("videos/t-1/", BucketType.PROCESSED);
    expect(s3.deleteObject).not.toHaveBeenCalled();
  });

  it("should let a storage failure fail the job, so BullMQ retries it", async () => {
    s3.deleteFolder.mockRejectedValue(new Error("R2 down"));

    await expect(
      processor.process(job({ bucket: BucketType.PROCESSED, prefix: "videos/t-1/" })),
    ).rejects.toThrow("R2 down");
  });
});
