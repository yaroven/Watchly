import { Test } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import { ImageService } from "../../../services/image/image.service";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoTranscodeScheduler } from "../../../services/queues/video-transcoder/video-transcode-scheduler.service";
import { TitleEngagementService } from "../../../services/title/title-engagement.service";
import { TitleService } from "../../../services/title/title.service";
import { TitleView } from "../../../services/title/title.types";
import { VideoService } from "../../../services/video/video.service";
import { TitlesService } from "./titles.service";

const view = (id: string, reaction: ReactionType | null): TitleView =>
  ({
    id,
    engagement: {
      averageScore: null,
      ratingCount: 0,
      likes: 0,
      dislikes: 0,
      watchlistCount: 0,
      commentCount: 0,
      viewer: { score: 7, reaction, inWatchlist: true },
    },
  }) as TitleView;

describe("TitlesService", () => {
  let service: TitlesService;
  let titleService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let images: { toPublicUrl: jest.Mock; deleteStoredImage: jest.Mock };
  let videos: {
    startUpload: jest.Mock;
    getPlaybackUrl: jest.Mock;
    completeUpload: jest.Mock;
    locateRaw: jest.Mock;
    removeTitleVideos: jest.Mock;
  };
  let transcodes: { schedule: jest.Mock };

  beforeEach(async () => {
    titleService = { findAll: jest.fn(), findOne: jest.fn(), update: jest.fn(), delete: jest.fn() };
    images = {
      toPublicUrl: jest.fn((key: string | null) => (key ? `https://cdn.test/${key}` : null)),
      deleteStoredImage: jest.fn(),
    };
    videos = {
      startUpload: jest.fn(),
      getPlaybackUrl: jest.fn(),
      completeUpload: jest.fn().mockResolvedValue("title-video/t-1"),
      locateRaw: jest.fn().mockResolvedValue("t-1"),
      removeTitleVideos: jest.fn(),
    };
    transcodes = { schedule: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TitlesService,
        { provide: TitleService, useValue: titleService },
        { provide: TitleEngagementService, useValue: {} },
        { provide: VideoService, useValue: videos },
        { provide: VideoTranscodeScheduler, useValue: transcodes },
        { provide: ImageService, useValue: images },
      ],
    }).compile();

    service = moduleRef.get(TitlesService);
  });

  it("should forward the viewer to the list read, or every vote renders as unknown", async () => {
    titleService.findAll.mockResolvedValue({ items: [], totalCount: 0 });

    await service.findAll({ page: 1, limit: 10 }, "en", undefined, [], "viewer-1");

    expect(titleService.findAll).toHaveBeenCalledWith(
      { page: 1, limit: 10 },
      "en",
      undefined,
      [],
      "viewer-1",
    );
  });

  it("should answer the vote Postgres holds, unchanged", async () => {
    titleService.findOne.mockResolvedValue(view("t-1", ReactionType.DISLIKE));

    const result = await service.findOne("t-1", "en", "viewer-1");

    expect(titleService.findOne).toHaveBeenCalledWith("t-1", "en", "viewer-1");
    expect(result?.engagement.viewer?.reaction).toBe(ReactionType.DISLIKE);
  });

  it("should forward the viewer from update, so an admin's echo is not blank", async () => {
    titleService.update.mockResolvedValue(view("t-1", null));

    await service.update("t-1", {} as never, "viewer-1");

    expect(titleService.update).toHaveBeenCalledWith("t-1", {}, "viewer-1");
  });

  it("should answer null for a title that does not exist", async () => {
    titleService.findOne.mockResolvedValue(null);

    await expect(service.findOne("gone", "en", "viewer-1")).resolves.toBeNull();
  });

  it("should treat a title's video as the movie", async () => {
    await service.startUpload("t-1", 1024);
    await service.getPlaybackUrl("t-1");

    expect(videos.startUpload).toHaveBeenCalledWith("t-1", 1024, VideoType.MOVIE);
    expect(videos.getPlaybackUrl).toHaveBeenCalledWith({
      type: VideoType.MOVIE,
      titleId: "t-1",
    });
  });

  it("should queue the transcode for the key the upload completed, once it has completed", async () => {
    const calls: string[] = [];
    videos.completeUpload.mockImplementation(() => {
      calls.push("complete");
      return Promise.resolve("title-video/t-1");
    });
    transcodes.schedule.mockImplementation(() => {
      calls.push("schedule");
      return Promise.resolve();
    });

    await service.completeUpload("t-1", "upload-1", []);

    expect(transcodes.schedule).toHaveBeenCalledWith({
      id: "t-1",
      type: VideoType.MOVIE,
      rawKey: "title-video/t-1",
    });
    expect(calls).toEqual(["complete", "schedule"]);
  });

  it("should queue nothing when the upload could not be completed", async () => {
    videos.completeUpload.mockRejectedValue(new Error("bad parts"));

    await expect(service.completeUpload("t-1", "upload-1", [])).rejects.toThrow("bad parts");
    expect(transcodes.schedule).not.toHaveBeenCalled();
  });

  it("should queue a transcode by hand for whatever key the raw video sits under", async () => {
    await service.scheduleTranscode("t-1");

    expect(videos.locateRaw).toHaveBeenCalledWith("t-1", VideoType.MOVIE);
    expect(transcodes.schedule).toHaveBeenCalledWith({
      id: "t-1",
      type: VideoType.MOVIE,
      rawKey: "t-1",
    });
  });

  it("should answer the poster as a url, never the stored key", async () => {
    titleService.findOne.mockResolvedValue({
      ...view("t-1", null),
      posterKey: "posters/t-1/v1.webp",
    });

    const result = await service.findOne("t-1", "en");

    expect(result?.posterUrl).toBe("https://cdn.test/posters/t-1/v1.webp");
    expect(result).not.toHaveProperty("posterKey");
  });

  it("should remove the title's videos and every poster once its row is gone", async () => {
    const stored = {
      id: "t-1",
      posterKey: "posters/titles/t-1/v1.webp",
      seasons: [
        { id: "s-1", posterKey: "posters/seasons/s-1/v1.webp", episodes: [{ id: "e-1" }] },
        { id: "s-2", posterKey: null, episodes: [] },
      ],
    };
    titleService.delete.mockResolvedValue({ view: view("t-1", null), stored });

    await service.delete("t-1");

    expect(videos.removeTitleVideos).toHaveBeenCalledWith(stored);
    expect(images.deleteStoredImage.mock.calls.map(([key]) => key).sort()).toEqual([
      null,
      "posters/seasons/s-1/v1.webp",
      "posters/titles/t-1/v1.webp",
    ]);
  });

  it("should remove nothing when the row could not be deleted", async () => {
    titleService.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("t-1")).rejects.toThrow("not found");
    expect(videos.removeTitleVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });
});
