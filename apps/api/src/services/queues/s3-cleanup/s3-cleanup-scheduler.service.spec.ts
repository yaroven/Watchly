import { getQueueToken } from "@nestjs/bullmq";
import { Test } from "@nestjs/testing";
import BucketType from "@services/s3/enums/bucket-type.enum";
import { S3_CLEANUP_JOB_NAME, S3_CLEANUP_QUEUE_NAME } from "./s3-cleanup-queue.options";
import { S3CleanupScheduler } from "./s3-cleanup-scheduler.service";

describe("S3CleanupScheduler", () => {
  let scheduler: S3CleanupScheduler;
  let queue: { add: jest.Mock };

  beforeEach(async () => {
    queue = { add: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        S3CleanupScheduler,
        { provide: getQueueToken(S3_CLEANUP_QUEUE_NAME), useValue: queue },
      ],
    }).compile();

    scheduler = moduleRef.get(S3CleanupScheduler);
  });

  it("should queue an object's deletion with the bucket and the key it names", async () => {
    const job = { bucket: BucketType.PROCESSED, key: "posters/titles/t-1/v1.webp" };

    await scheduler.schedule(job);

    expect(queue.add).toHaveBeenCalledWith(S3_CLEANUP_JOB_NAME, job, {
      jobId: `s3-cleanup-${BucketType.PROCESSED}-posters/titles/t-1/v1.webp`,
    });
  });

  it("should queue a folder's deletion under an id of its own", async () => {
    const job = { bucket: BucketType.PROCESSED, prefix: "videos/t-1/" };

    await scheduler.schedule(job);

    expect(queue.add).toHaveBeenCalledWith(S3_CLEANUP_JOB_NAME, job, {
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

  it("should let a failure to queue reach the caller", async () => {
    queue.add.mockRejectedValue(new Error("Redis down"));

    await expect(scheduler.schedule({ bucket: BucketType.RAW, key: "t-1" })).rejects.toThrow(
      "Redis down",
    );
  });
});
