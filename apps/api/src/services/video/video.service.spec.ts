import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { VideoRepository } from "@repositories/video.repository";
import { PrismaService } from "../prisma/prisma.service";
import { S3CleanupScheduler } from "../queues/s3-cleanup/s3-cleanup-scheduler.service";
import { S3CleanupJob } from "../queues/s3-cleanup/s3-cleanup.types";
import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { TranscodeAbortedError } from "../queues/video-transcoder/utils/transcode-aborted.error";
import { VideoTranscodeScheduler } from "../queues/video-transcoder/video-transcode-scheduler.service";
import BucketType from "../s3/enums/bucket-type.enum";
import { S3Service } from "../s3/s3.service";
import { VideoLocation } from "../s3/video-location";
import { VideoService } from "./video.service";

describe("VideoService", () => {
  let service: VideoService;
  let s3ServiceMock: jest.Mocked<S3Service>;
  let schedulerMock: jest.Mocked<VideoTranscodeScheduler>;
  let prismaMock: jest.Mocked<PrismaService>;
  let cleanupMock: { schedule: jest.Mock };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideoService,
        VideoRepository,
        {
          provide: S3Service,
          useValue: {
            startMultipartUpload: jest.fn(),
            completeMultipartUpload: jest.fn(),
            abortMultipartUpload: jest.fn(),
            getReadPresignedUrl: jest.fn(),
            objectExists: jest.fn(),
            deleteObject: jest.fn(),
            deleteFolder: jest.fn(),
          },
        },
        {
          provide: S3CleanupScheduler,
          useFactory: (s3: S3Service) => {
            cleanupMock = {
              schedule: jest.fn((job: S3CleanupJob) =>
                "prefix" in job
                  ? s3.deleteFolder(job.prefix, job.bucket)
                  : s3.deleteObject(job.key, job.bucket),
              ),
            };
            return cleanupMock;
          },
          inject: [S3Service],
        },
        {
          provide: VideoTranscodeScheduler,
          useValue: {
            schedule: jest.fn(),
            cancelScheduled: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            episode: { findUnique: jest.fn(), updateMany: jest.fn() },
            title: { findUnique: jest.fn(), updateMany: jest.fn() },
            videoTranscodingProgress: { upsert: jest.fn(), findUnique: jest.fn() },
            $transaction: jest.fn().mockImplementation((ops: unknown[]) => Promise.all(ops)),
          },
        },
      ],
    }).compile();

    service = module.get<VideoService>(VideoService);
    s3ServiceMock = module.get(S3Service) as jest.Mocked<S3Service>;
    schedulerMock = module.get(VideoTranscodeScheduler) as jest.Mocked<VideoTranscodeScheduler>;
    prismaMock = module.get(PrismaService) as jest.Mocked<PrismaService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("startUpload", () => {
    describe("should delegate to S3Service", () => {
      it("always", async () => {
        const startResponse = { uploadId: "upload-1", partSize: 8, parts: [] };
        (s3ServiceMock.startMultipartUpload as jest.Mock).mockResolvedValue(startResponse);

        const result = await service.startUpload("asset-1", 1000, VideoType.MOVIE);

        expect(s3ServiceMock.startMultipartUpload).toHaveBeenCalledWith(
          "title-video/asset-1",
          BucketType.RAW,
          1000,
        );
        expect(result).toEqual(startResponse);
      });
    });
  });

  describe("completeUpload", () => {
    describe("should delegate to S3Service", () => {
      it("always", async () => {
        const parts = [{ partNumber: 1, eTag: "etag-1" }];

        await service.completeUpload("asset-1", "upload-1", parts, VideoType.MOVIE);

        expect(s3ServiceMock.completeMultipartUpload).toHaveBeenCalledWith(
          "title-video/asset-1",
          BucketType.RAW,
          "upload-1",
          parts,
        );
      });
    });

    it("should answer the very key it uploaded to, for the caller to schedule", async () => {
      const rawKey = await service.completeUpload("asset-1", "upload-1", [], VideoType.EPISODE);

      const [writtenKey] = s3ServiceMock.completeMultipartUpload.mock.calls[0];
      expect(rawKey).toBe(writtenKey);
      expect(rawKey).toBe("episode-video/asset-1");
    });

    it("should leave the queue to its caller", async () => {
      await service.completeUpload("asset-1", "upload-1", [], VideoType.MOVIE);

      expect(schedulerMock.schedule).not.toHaveBeenCalled();
    });
  });

  describe("abortUpload", () => {
    describe("should delegate to S3Service", () => {
      it("always", async () => {
        await service.abortUpload("asset-1", "upload-1", VideoType.EPISODE);

        expect(s3ServiceMock.abortMultipartUpload).toHaveBeenCalledWith(
          "episode-video/asset-1",
          BucketType.RAW,
          "upload-1",
        );
      });
    });
  });

  describe("getPlaybackUrl", () => {
    const MOVIE = VideoLocation.movie("title-1");
    const EPISODE = VideoLocation.episode("title-1", "season-1", "episode-1");

    it("returns a presigned url for the movie's manifest", async () => {
      s3ServiceMock.objectExists.mockResolvedValue(true);
      s3ServiceMock.getReadPresignedUrl.mockResolvedValue("read-url");

      const result = await service.getPlaybackUrl(MOVIE);

      expect(s3ServiceMock.getReadPresignedUrl).toHaveBeenCalledWith(
        "videos/title-1/master.m3u8",
        BucketType.PROCESSED,
      );
      expect(result).toEqual({ url: "read-url" });
    });

    it("builds the nested key for an episode", async () => {
      s3ServiceMock.objectExists.mockResolvedValue(true);
      s3ServiceMock.getReadPresignedUrl.mockResolvedValue("read-url");

      await service.getPlaybackUrl(EPISODE);

      expect(s3ServiceMock.getReadPresignedUrl).toHaveBeenCalledWith(
        "videos/title-1/season-1/episode-1/master.m3u8",
        BucketType.PROCESSED,
      );
    });

    it("answers 404 when the manifest is not there", async () => {
      s3ServiceMock.objectExists.mockResolvedValue(false);

      await expect(service.getPlaybackUrl(MOVIE)).rejects.toThrow(NotFoundException);
    });

    it("does not presign a key it could not confirm", async () => {
      s3ServiceMock.objectExists.mockResolvedValue(false);

      await expect(service.getPlaybackUrl(MOVIE)).rejects.toThrow(NotFoundException);
      expect(s3ServiceMock.getReadPresignedUrl).not.toHaveBeenCalled();
    });

    it("lets a stat failure surface instead of reading as absent", async () => {
      s3ServiceMock.objectExists.mockRejectedValue(new Error("network down"));

      await expect(service.getPlaybackUrl(MOVIE)).rejects.toThrow("network down");
    });
  });

  describe("locateRaw", () => {
    it("should answer the key the upload wrote, without asking the bucket", () => {
      expect(service.locateRaw("ep-1", VideoType.EPISODE)).toBe("episode-video/ep-1");
      expect(s3ServiceMock.objectExists).not.toHaveBeenCalled();
    });
  });

  describe("cleanup", () => {
    let stored: Set<string>;

    const keysIn = (bucket: BucketType) =>
      [...stored]
        .filter((key) => key.startsWith(`${bucket}:`))
        .map((key) => key.slice(bucket.length + 1));

    beforeEach(() => {
      stored = new Set(
        [
          [BucketType.RAW, "title-video/t-1"],
          [BucketType.RAW, "episode-video/ep-1"],
          [BucketType.RAW, "episode-video/ep-2"],
          [BucketType.RAW, "episode-video/ep-other"],
          [BucketType.PROCESSED, "videos/t-1/master.m3u8"],
          [BucketType.PROCESSED, "videos/t-1/s-1/ep-1/master.m3u8"],
          [BucketType.PROCESSED, "videos/t-1/s-2/ep-2/master.m3u8"],
          [BucketType.PROCESSED, "videos/t-other/master.m3u8"],
        ].map(([bucket, key]) => `${bucket}:${key}`),
      );
      s3ServiceMock.deleteObject.mockImplementation((key, bucket) => {
        stored.delete(`${bucket}:${key}`);
        return Promise.resolve();
      });
      s3ServiceMock.deleteFolder.mockImplementation((prefix, bucket) => {
        for (const key of [...stored]) {
          if (key.startsWith(`${bucket}:${prefix}`)) stored.delete(key);
        }
        return Promise.resolve(0);
      });
      schedulerMock.cancelScheduled.mockResolvedValue(undefined);
    });

    it("should leave no video of a title, its seasons or their episodes", async () => {
      await service.removeTitleVideos({
        id: "t-1",
        seasons: [{ episodes: [{ id: "ep-1" }] }, { episodes: [{ id: "ep-2" }] }],
      });

      expect(keysIn(BucketType.RAW)).toEqual(["episode-video/ep-other"]);
      expect(keysIn(BucketType.PROCESSED)).toEqual(["videos/t-other/master.m3u8"]);
      expect(schedulerMock.cancelScheduled).toHaveBeenCalledWith("t-1", VideoType.MOVIE);
      expect(schedulerMock.cancelScheduled).toHaveBeenCalledWith("ep-2", VideoType.EPISODE);
    });

    it("should leave no video of a season and keep its siblings", async () => {
      await service.removeSeasonVideos({ id: "s-1", titleId: "t-1", episodes: [{ id: "ep-1" }] });

      expect(keysIn(BucketType.RAW)).not.toContain("episode-video/ep-1");
      expect(keysIn(BucketType.RAW)).toContain("episode-video/ep-2");
      expect(keysIn(BucketType.PROCESSED)).not.toContain("videos/t-1/s-1/ep-1/master.m3u8");
      expect(keysIn(BucketType.PROCESSED)).toContain("videos/t-1/s-2/ep-2/master.m3u8");
    });

    it("should leave no video of an episode and keep the rest of its season", async () => {
      await service.removeEpisodeVideo({ id: "ep-1", seasonId: "s-1", season: { titleId: "t-1" } });

      expect(keysIn(BucketType.RAW)).not.toContain("episode-video/ep-1");
      expect(keysIn(BucketType.PROCESSED)).toEqual([
        "videos/t-1/master.m3u8",
        "videos/t-1/s-2/ep-2/master.m3u8",
        "videos/t-other/master.m3u8",
      ]);
      expect(schedulerMock.cancelScheduled).toHaveBeenCalledWith("ep-1", VideoType.EPISODE);
    });

    it("should only schedule the deletions, leaving the storage to the queue", async () => {
      cleanupMock.schedule.mockResolvedValue(undefined);

      await service.removeEpisodeVideo({ id: "ep-1", seasonId: "s-1", season: { titleId: "t-1" } });

      expect(s3ServiceMock.deleteObject).not.toHaveBeenCalled();
      expect(s3ServiceMock.deleteFolder).not.toHaveBeenCalled();
      expect(cleanupMock.schedule.mock.calls.map(([job]) => job)).toEqual(
        expect.arrayContaining([
          { bucket: BucketType.RAW, key: "episode-video/ep-1" },
          { bucket: BucketType.PROCESSED, prefix: "videos/t-1/s-1/ep-1/" },
        ]),
      );
      expect(cleanupMock.schedule).toHaveBeenCalledTimes(2);
    });

    it("should still cancel a transcode that has not started, without waiting for the queue", async () => {
      cleanupMock.schedule.mockResolvedValue(undefined);

      await service.removeEpisodeVideo({ id: "ep-1", seasonId: "s-1", season: { titleId: "t-1" } });

      expect(schedulerMock.cancelScheduled).toHaveBeenCalledWith("ep-1", VideoType.EPISODE);
    });

    it("should carry on past a failed delete", async () => {
      s3ServiceMock.deleteObject.mockRejectedValue(new Error("boom"));

      await expect(
        service.removeEpisodeVideo({ id: "ep-1", seasonId: "s-1", season: { titleId: "t-1" } }),
      ).resolves.toBeUndefined();
      expect(keysIn(BucketType.PROCESSED)).not.toContain("videos/t-1/s-1/ep-1/master.m3u8");
    });
  });

  describe("exists / ensureExists", () => {
    it("reads the episode table for an episode", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue({ id: "ep-1" });

      await expect(service.exists("ep-1", VideoType.EPISODE)).resolves.toBe(true);
      expect(prismaMock.title.findUnique).not.toHaveBeenCalled();
    });

    it("reads the title table for a movie", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue({ id: "mv-1" });

      await expect(service.exists("mv-1", VideoType.MOVIE)).resolves.toBe(true);
      expect(prismaMock.episode.findUnique).not.toHaveBeenCalled();
    });

    it("throws TranscodeAbortedError when the row is gone", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.ensureExists("mv-1", VideoType.MOVIE)).rejects.toThrow(
        TranscodeAbortedError,
      );
    });
  });

  describe("updateStatus", () => {
    it("updates both the episode and its title, in one transaction", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue({
        season: { titleId: "title-1" },
      });

      await service.updateStatus("ep-1", VideoType.EPISODE, "COMPLETED");

      expect(prismaMock.episode.updateMany).toHaveBeenCalledWith({
        where: { id: "ep-1" },
        data: { transcodingStatus: "COMPLETED" },
      });
      expect(prismaMock.title.updateMany).toHaveBeenCalledWith({
        where: { id: "title-1" },
        data: { transcodingStatus: "COMPLETED" },
      });
      expect(prismaMock.$transaction).toHaveBeenCalled();
    });

    it("does nothing when the episode no longer exists", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(null);

      await service.updateStatus("ep-1", VideoType.EPISODE, "COMPLETED");

      expect(prismaMock.episode.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.title.updateMany).not.toHaveBeenCalled();
    });

    it("updates only the title for a movie", async () => {
      await service.updateStatus("mov-1", VideoType.MOVIE, "COMPLETED");

      expect(prismaMock.title.updateMany).toHaveBeenCalledWith({
        where: { id: "mov-1" },
        data: { transcodingStatus: "COMPLETED" },
      });
    });
  });

  describe("getProgress", () => {
    it("reads the row for the arc the type names", async () => {
      const prog = { progressPercentage: 50 };
      (prismaMock.videoTranscodingProgress.findUnique as jest.Mock).mockResolvedValue(prog);

      const result = await service.getProgress("vid-1", VideoType.MOVIE);

      expect(prismaMock.videoTranscodingProgress.findUnique).toHaveBeenCalledWith({
        where: { titleId: "vid-1" },
      });
      expect(result).toEqual(prog);
    });

    it("answers the view, not the row", async () => {
      (prismaMock.videoTranscodingProgress.findUnique as jest.Mock).mockResolvedValue({
        id: "progress-1",
        progressPercentage: 50,
        unrelatedColumn: "must not leak",
      });

      const result = await service.getProgress("vid-1", VideoType.MOVIE);

      expect(Object.keys(result!).sort()).toEqual([
        "createdAt",
        "episodeId",
        "id",
        "progressPercentage",
        "titleId",
        "updatedAt",
      ]);
    });

    it("answers null when nothing has been recorded", async () => {
      (prismaMock.videoTranscodingProgress.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.getProgress("vid-1", VideoType.MOVIE)).resolves.toBeNull();
    });
  });

  describe("updateProgress", () => {
    it("upserts the percentage when the entity exists", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue({ id: "vid-1" });

      await service.updateProgress("vid-1", VideoType.MOVIE, 80);

      expect(prismaMock.videoTranscodingProgress.upsert).toHaveBeenCalledWith({
        where: { titleId: "vid-1" },
        update: { progressPercentage: 80 },
        create: { titleId: "vid-1", progressPercentage: 80 },
      });
    });

    it("writes nothing when the entity is gone", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue(null);

      await service.updateProgress("vid-1", VideoType.MOVIE, 80);

      expect(prismaMock.videoTranscodingProgress.upsert).not.toHaveBeenCalled();
    });
  });
});
