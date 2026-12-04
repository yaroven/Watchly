import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SeasonRepository } from "@repositories/season.repository";
import { ImageService } from "../image/image.service";
import { TitleService } from "../title/title.service";
import { VideoService } from "../video/video.service";
import { SeasonService } from "./season.service";

describe("SeasonService", () => {
  const view = { id: "s-1", posterKey: "posters/seasons/s-1/v1.webp" };
  const stored = {
    id: "s-1",
    titleId: "t-1",
    posterKey: "posters/seasons/s-1/v1.webp",
    episodes: [{ id: "e-1" }],
  };

  let service: SeasonService;
  let seasons: {
    create: jest.Mock;
    update: jest.Mock;
    findAssets: jest.Mock;
    delete: jest.Mock;
  };
  let titles: { exists: jest.Mock };
  let images: { deleteStoredImage: jest.Mock };
  let videos: { removeSeasonVideos: jest.Mock };
  let calls: string[];

  beforeEach(async () => {
    calls = [];
    titles = { exists: jest.fn().mockResolvedValue(true) };
    seasons = {
      create: jest.fn().mockResolvedValue(view),
      update: jest.fn().mockResolvedValue(view),
      findAssets: jest.fn().mockImplementation(() => {
        calls.push("read");
        return Promise.resolve(stored);
      }),
      delete: jest.fn().mockImplementation(() => {
        calls.push("row");
        return Promise.resolve(view);
      }),
    };
    images = {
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
        SeasonService,
        { provide: SeasonRepository, useValue: seasons },
        { provide: TitleService, useValue: titles },
        { provide: ImageService, useValue: images },
        { provide: VideoService, useValue: videos },
      ],
    }).compile();

    service = moduleRef.get(SeasonService);
  });

  it("should remove the season's videos and poster, after its row is gone", async () => {
    await expect(service.delete("s-1")).resolves.toBe(view);

    expect(videos.removeSeasonVideos).toHaveBeenCalledWith(stored);
    expect(images.deleteStoredImage).toHaveBeenCalledWith(stored.posterKey);
    expect(calls.slice(0, 2)).toEqual(["read", "row"]);
    expect(calls.slice(2).sort()).toEqual(["poster", "videos"]);
  });

  it("should remove no file when the row could not be deleted", async () => {
    seasons.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("s-1")).rejects.toThrow("not found");
    expect(videos.removeSeasonVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });

  it("should answer 404 and touch neither the row nor a file when the season is not there", async () => {
    seasons.findAssets.mockResolvedValue(null);

    await expect(service.delete("s-1")).rejects.toThrow(NotFoundException);
    expect(seasons.delete).not.toHaveBeenCalled();
    expect(videos.removeSeasonVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });

  describe("the title a season hangs off", () => {
    const data = { titleId: "gone", number: 1 } as never;

    it("should answer 404 on create when the title does not exist, before writing", async () => {
      titles.exists.mockResolvedValue(false);

      await expect(service.create(data)).rejects.toThrow(NotFoundException);
      expect(titles.exists).toHaveBeenCalledWith("gone");
      expect(seasons.create).not.toHaveBeenCalled();
    });

    it("should answer 404 on a move to a title that does not exist, before writing", async () => {
      titles.exists.mockResolvedValue(false);

      await expect(service.update("s-1", data)).rejects.toThrow(NotFoundException);
      expect(seasons.update).not.toHaveBeenCalled();
    });

    it("should write once the title is there", async () => {
      await expect(service.create(data)).resolves.toBe(view);
      expect(seasons.create).toHaveBeenCalledWith(data);
    });
  });
});
