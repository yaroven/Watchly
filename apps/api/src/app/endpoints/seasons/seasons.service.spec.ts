import { Test } from "@nestjs/testing";
import { ImageService } from "../../../services/image/image.service";
import { SeasonService } from "../../../services/season/season.service";
import { VideoService } from "../../../services/video/video.service";
import { SeasonsService } from "./seasons.service";

describe("SeasonsService", () => {
  const view = {
    id: "s-1",
    titleId: "t-1",
    posterKey: "posters/seasons/s-1/v1.webp",
    content: { locale: "en", fallback: false },
  };

  let service: SeasonsService;
  let seasons: { findOne: jest.Mock; delete: jest.Mock };
  let images: { toPublicUrl: jest.Mock; deleteStoredImage: jest.Mock };
  let videos: { removeSeasonVideos: jest.Mock };
  let calls: string[];

  beforeEach(async () => {
    calls = [];
    seasons = {
      findOne: jest.fn().mockResolvedValue(view),
      delete: jest.fn().mockImplementation(() => {
        calls.push("row");
        return Promise.resolve({
          view,
          stored: {
            id: "s-1",
            titleId: "t-1",
            posterKey: view.posterKey,
            episodes: [{ id: "e-1" }],
          },
        });
      }),
    };
    images = {
      toPublicUrl: jest.fn((key: string | null) => (key ? `https://cdn.test/${key}` : null)),
      deleteStoredImage: jest.fn().mockImplementation(() => {
        calls.push("poster");
        return Promise.resolve();
      }),
    };
    videos = {
      removeSeasonVideos: jest.fn().mockImplementation(() => {
        calls.push("videos");
        return Promise.resolve();
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        SeasonsService,
        { provide: SeasonService, useValue: seasons },
        { provide: ImageService, useValue: images },
        { provide: VideoService, useValue: videos },
      ],
    }).compile();

    service = moduleRef.get(SeasonsService);
  });

  it("should answer the poster as a url, never the stored key", async () => {
    const result = await service.findOne("s-1", "en");

    expect(result?.posterUrl).toBe("https://cdn.test/posters/seasons/s-1/v1.webp");
    expect(result).not.toHaveProperty("posterKey");
  });

  it("should answer null for a season that does not exist", async () => {
    seasons.findOne.mockResolvedValue(null);

    await expect(service.findOne("gone", "en")).resolves.toBeNull();
  });

  it("should remove the season's videos and poster once its row is gone", async () => {
    await service.delete("s-1");

    expect(videos.removeSeasonVideos).toHaveBeenCalledWith(
      expect.objectContaining({ id: "s-1", titleId: "t-1", episodes: [{ id: "e-1" }] }),
    );
    expect(images.deleteStoredImage).toHaveBeenCalledWith(view.posterKey);
    expect(calls[0]).toBe("row");
    expect(calls.slice(1).sort()).toEqual(["poster", "videos"]);
  });

  it("should remove nothing when the row could not be deleted", async () => {
    seasons.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("s-1")).rejects.toThrow("not found");
    expect(videos.removeSeasonVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });
});
