import { ExecutionContext, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { JwtAuthGuard } from "../../../guards/jwt-auth.guard";
import { RolesGuard } from "../../../guards/roles.guard";
import { EpisodeService } from "../../../services/episode/episode.service";
import { EpisodeExistsPipe } from "../../../services/episode/utils/episode-exists.pipe";
import { PrismaService } from "../../../services/prisma/prisma.service";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoTranscodeScheduler } from "../../../services/queues/video-transcoder/video-transcode-scheduler.service";
import { VideoService } from "../../../services/video/video.service";
import { EpisodesController } from "./episodes.controller";
import { EpisodesService } from "./episodes.service";

describe("EpisodeMediaController", () => {
  const EPISODE_ID = "11111111-1111-4111-8111-111111111111";

  let app: INestApplication;
  let videoService: Record<string, jest.Mock>;
  let transcodes: { schedule: jest.Mock };
  let episodeExists: boolean;

  beforeEach(async () => {
    episodeExists = true;
    videoService = {
      startUpload: jest.fn().mockResolvedValue({ uploadId: "upload-1", parts: [] }),
      completeUpload: jest.fn().mockResolvedValue(`episode-video/${EPISODE_ID}`),
      abortUpload: jest.fn().mockResolvedValue(undefined),
      locateRaw: jest.fn().mockResolvedValue(`episode-video/${EPISODE_ID}`),
    };

    transcodes = { schedule: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      controllers: [EpisodesController],
      providers: [
        EpisodeExistsPipe,
        { provide: EpisodeService, useValue: {} },
        EpisodesService,
        { provide: VideoService, useValue: videoService },
        { provide: VideoTranscodeScheduler, useValue: transcodes },
        {
          provide: PrismaService,
          useValue: {
            episode: {
              findUnique: jest.fn(() => Promise.resolve(episodeExists ? { id: EPISODE_ID } : null)),
            },
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: (_: ExecutionContext) => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: (_: ExecutionContext) => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  describe("transcode", () => {
    it("should schedule transcoding tagged as an episode", async () => {
      await request(app.getHttpServer()).post(`/episodes/${EPISODE_ID}/transcode`).expect(201);

      expect(videoService.locateRaw).toHaveBeenCalledWith(EPISODE_ID, VideoType.EPISODE);
      expect(transcodes.schedule).toHaveBeenCalledWith({
        id: EPISODE_ID,
        type: VideoType.EPISODE,
        rawKey: `episode-video/${EPISODE_ID}`,
      });
    });

    it("should answer 404 for an episode that does not exist, without scheduling", async () => {
      episodeExists = false;

      await request(app.getHttpServer()).post(`/episodes/${EPISODE_ID}/transcode`).expect(404);

      expect(transcodes.schedule).not.toHaveBeenCalled();
    });
  });

  describe("startUpload", () => {
    it("should forward the id and size", async () => {
      await request(app.getHttpServer())
        .post(`/episodes/${EPISODE_ID}/upload-url`)
        .send({ fileSize: 1000 })
        .expect(201);

      expect(videoService.startUpload).toHaveBeenCalledWith(EPISODE_ID, 1000, VideoType.EPISODE);
    });

    it("should answer 404 for an episode that does not exist", async () => {
      episodeExists = false;

      await request(app.getHttpServer())
        .post(`/episodes/${EPISODE_ID}/upload-url`)
        .send({ fileSize: 1000 })
        .expect(404);

      expect(videoService.startUpload).not.toHaveBeenCalled();
    });
  });

  describe("completeUpload", () => {
    it("should forward the upload id and parts", async () => {
      const parts = [{ partNumber: 1, eTag: "etag-1" }];

      await request(app.getHttpServer())
        .post(`/episodes/${EPISODE_ID}/upload-url/complete`)
        .send({ uploadId: "upload-1", parts })
        .expect(201);

      expect(videoService.completeUpload).toHaveBeenCalledWith(
        EPISODE_ID,
        "upload-1",
        parts,
        VideoType.EPISODE,
      );
      expect(transcodes.schedule).toHaveBeenCalledWith({
        id: EPISODE_ID,
        type: VideoType.EPISODE,
        rawKey: `episode-video/${EPISODE_ID}`,
      });
    });

    it("should answer 404 for an episode that does not exist", async () => {
      episodeExists = false;

      await request(app.getHttpServer())
        .post(`/episodes/${EPISODE_ID}/upload-url/complete`)
        .send({ uploadId: "upload-1", parts: [{ partNumber: 1, eTag: "etag-1" }] })
        .expect(404);

      expect(videoService.completeUpload).not.toHaveBeenCalled();
      expect(transcodes.schedule).not.toHaveBeenCalled();
    });
  });

  describe("abortUpload", () => {
    it("should abort even when the episode no longer exists", async () => {
      episodeExists = false;

      await request(app.getHttpServer())
        .delete(`/episodes/${EPISODE_ID}/upload-url/upload-1`)
        .expect(200);

      expect(videoService.abortUpload).toHaveBeenCalledWith(
        EPISODE_ID,
        "upload-1",
        VideoType.EPISODE,
      );
    });
  });
});
