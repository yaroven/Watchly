import { ExecutionContext, INestApplication, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { JwtAuthGuard } from "../../../guards/jwt-auth.guard";
import { RolesGuard } from "../../../guards/roles.guard";
import { ImageService } from "../../../services/image/image.service";
import { PrismaService } from "../../../services/prisma/prisma.service";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoTranscodeScheduler } from "../../../services/queues/video-transcoder/video-transcode-scheduler.service";
import { TitleEngagementService } from "../../../services/title/title-engagement.service";
import { TitleService } from "../../../services/title/title.service";
import { TitleExistsPipe } from "../../../services/title/utils/title-exists.pipe";
import { VideoService } from "../../../services/video/video.service";
import { TitlesController } from "./titles.controller";
import { TitlesService } from "./titles.service";

describe("TitleMediaController", () => {
  const TITLE_ID = "11111111-1111-4111-8111-111111111111";

  let app: INestApplication;
  let videoService: Record<string, jest.Mock>;
  let transcodes: { schedule: jest.Mock };
  let titleExists: boolean;

  beforeEach(async () => {
    titleExists = true;
    videoService = {
      startUpload: jest.fn().mockResolvedValue({ uploadId: "upload-1", parts: [] }),
      completeUpload: jest.fn().mockResolvedValue(`title-video/${TITLE_ID}`),
      abortUpload: jest.fn().mockResolvedValue(undefined),
      locateRaw: jest.fn().mockResolvedValue(`title-video/${TITLE_ID}`),
      getPlaybackUrl: jest.fn().mockResolvedValue({ url: "https://example.test/m3u8" }),
    };

    transcodes = { schedule: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      controllers: [TitlesController],
      providers: [
        TitleExistsPipe,
        { provide: TitleService, useValue: {} },
        TitlesService,
        { provide: TitleEngagementService, useValue: {} },
        { provide: VideoService, useValue: videoService },
        { provide: VideoTranscodeScheduler, useValue: transcodes },
        {
          provide: ImageService,
          useValue: {
            toPublicUrl: (key: string | null) => (key ? `https://cdn.test/${key}` : null),
            deleteStoredImage: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            title: {
              findUnique: jest.fn(() => Promise.resolve(titleExists ? { id: TITLE_ID } : null)),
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

  describe("startUpload", () => {
    it("should forward the id and size, tagged as a movie", async () => {
      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/upload-url`)
        .send({ fileSize: 1000 })
        .expect(201);

      expect(videoService.startUpload).toHaveBeenCalledWith(TITLE_ID, 1000, VideoType.MOVIE);
    });

    it("should answer 404 for a title that does not exist, without starting an upload", async () => {
      titleExists = false;

      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/upload-url`)
        .send({ fileSize: 1000 })
        .expect(404);

      expect(videoService.startUpload).not.toHaveBeenCalled();
    });
  });

  describe("completeUpload", () => {
    it("should forward the upload id and parts", async () => {
      const parts = [{ partNumber: 1, eTag: "etag-1" }];

      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/upload-url/complete`)
        .send({ uploadId: "upload-1", parts })
        .expect(201);

      expect(videoService.completeUpload).toHaveBeenCalledWith(
        TITLE_ID,
        "upload-1",
        parts,
        VideoType.MOVIE,
      );
      expect(transcodes.schedule).toHaveBeenCalledWith({
        id: TITLE_ID,
        type: VideoType.MOVIE,
        rawKey: `title-video/${TITLE_ID}`,
      });
    });

    it("should answer 404 for a title that does not exist", async () => {
      titleExists = false;

      await request(app.getHttpServer())
        .post(`/titles/${TITLE_ID}/upload-url/complete`)
        .send({ uploadId: "upload-1", parts: [{ partNumber: 1, eTag: "etag-1" }] })
        .expect(404);

      expect(videoService.completeUpload).not.toHaveBeenCalled();
      expect(transcodes.schedule).not.toHaveBeenCalled();
    });
  });

  describe("abortUpload", () => {
    it("should abort even when the title no longer exists", async () => {
      titleExists = false;

      await request(app.getHttpServer())
        .delete(`/titles/${TITLE_ID}/upload-url/upload-1`)
        .expect(200);

      expect(videoService.abortUpload).toHaveBeenCalledWith(TITLE_ID, "upload-1", VideoType.MOVIE);
    });
  });

  describe("transcode", () => {
    it("should schedule transcoding for the movie", async () => {
      await request(app.getHttpServer()).post(`/titles/${TITLE_ID}/transcode`).expect(201);

      expect(videoService.locateRaw).toHaveBeenCalledWith(TITLE_ID, VideoType.MOVIE);
      expect(transcodes.schedule).toHaveBeenCalledWith({
        id: TITLE_ID,
        type: VideoType.MOVIE,
        rawKey: `title-video/${TITLE_ID}`,
      });
    });

    it("should answer 404 for a title that does not exist, without scheduling", async () => {
      titleExists = false;

      await request(app.getHttpServer()).post(`/titles/${TITLE_ID}/transcode`).expect(404);

      expect(transcodes.schedule).not.toHaveBeenCalled();
    });
  });

  describe("getPlaybackUrl", () => {
    it("should ask for the movie's manifest without a separate existence check", async () => {
      titleExists = false;

      await request(app.getHttpServer()).get(`/titles/${TITLE_ID}/video`).expect(200);

      expect(videoService.getPlaybackUrl).toHaveBeenCalledWith({
        type: VideoType.MOVIE,
        titleId: TITLE_ID,
      });
    });

    it("should surface the 404 the media service raises", async () => {
      videoService.getPlaybackUrl.mockRejectedValue(
        new NotFoundException("This title has no playable media yet"),
      );

      await request(app.getHttpServer()).get(`/titles/${TITLE_ID}/video`).expect(404);
    });
  });
});
