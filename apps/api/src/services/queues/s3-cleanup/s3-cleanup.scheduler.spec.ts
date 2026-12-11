import { getQueueToken } from "@nestjs/bullmq";
import { Test } from "@nestjs/testing";
import BucketType from "@services/s3/enums/bucket-type.enum";
import { S3Service } from "@services/s3/s3.service";
import {
  DELETE_OBJECT_JOB_NAME,
  DELETE_PREFIX_JOB_NAME,
  S3_CLEANUP_QUEUE_NAME,
} from "./s3-cleanup-queue.options";
import { S3CleanupScheduler } from "./s3-cleanup.scheduler";

describe("S3CleanupScheduler", () => {
  let scheduler: S3CleanupScheduler;
  let queue: { add: jest.Mock };
  let s3: { deleteObject: jest.Mock; deleteFolder: jest.Mock };

  beforeEach(async () => {
    queue = { add: jest.fn().mockResolvedValue(undefined) };
    s3 = {
      deleteObject: jest.fn().mockResolvedValue(undefined),
      deleteFolder: jest.fn().mockResolvedValue(0),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        S3CleanupScheduler,
        { provide: getQueueToken(S3_CLEANUP_QUEUE_NAME), useValue: queue },
        { provide: S3Service, useValue: s3 },
      ],
    }).compile();

    scheduler = moduleRef.get(S3CleanupScheduler);
  });

  it("should queue an object's deletion under the job that names it, with the bucket and the key", async () => {
    const job = { bucket: BucketType.PROCESSED, key: "posters/titles/t-1/v1.webp" };

    await scheduler.schedule(job);

    expect(queue.add).toHaveBeenCalledWith(DELETE_OBJECT_JOB_NAME, job, {
      jobId: `s3-cleanup-${BucketType.PROCESSED}-posters/titles/t-1/v1.webp`,
    });
  });

  it("should queue a folder's deletion as a prefix job under an id of its own", async () => {
    const job = { bucket: BucketType.PROCESSED, prefix: "videos/t-1/" };

    await scheduler.schedule(job);

    expect(queue.add).toHaveBeenCalledWith(DELETE_PREFIX_JOB_NAME, job, {
      jobId: `s3-cleanup-${BucketType.PROCESSED}-prefix-videos/t-1/`,
    });
  });

  it("should give the same key in two buckets two jobs, so neither swallows the other", async () => {
    await scheduler.schedule({ bucket: BucketType.RAW, key: "t-1" });
    await scheduler.schedule({ bucket: BucketType.PROCESSED, key: "t-1" });

    const [[, , first], [, , second]] = queue.add.mock.calls as [
      [string, unknown, { jobId: string }],
      [string, unknown, { jobId: string }],
    ];
    expect(first.jobId).not.toBe(second.jobId);
  });

  it("should not touch storage itself while the queue takes the job", async () => {
    await scheduler.schedule({ bucket: BucketType.PROCESSED, prefix: "videos/t-1/" });

    expect(s3.deleteFolder).not.toHaveBeenCalled();
    expect(s3.deleteObject).not.toHaveBeenCalled();
  });

  describe("with Redis unreachable", () => {
    beforeEach(() => queue.add.mockRejectedValue(new Error("connect ECONNREFUSED")));

    it("should delete the object on the spot rather than leave it behind", async () => {
      await scheduler.schedule({ bucket: BucketType.RAW, key: "episode-video/ep-1" });

      expect(s3.deleteObject).toHaveBeenCalledWith("episode-video/ep-1", BucketType.RAW);
    });

    it("should delete the folder on the spot rather than leave it behind", async () => {
      await scheduler.schedule({ bucket: BucketType.PROCESSED, prefix: "videos/t-1/" });

      expect(s3.deleteFolder).toHaveBeenCalledWith("videos/t-1/", BucketType.PROCESSED);
    });

    it("should let a storage failure on the spot reach the caller", async () => {
      s3.deleteObject.mockRejectedValue(new Error("R2 down"));

      await expect(
        scheduler.schedule({ bucket: BucketType.RAW, key: "episode-video/ep-1" }),
      ).rejects.toThrow("R2 down");
    });
  });
});
