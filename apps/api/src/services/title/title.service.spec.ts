import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { TitleRepository } from "../../repositories/title.repository";
import { ImageService } from "../image/image.service";
import { VideoService } from "../video/video.service";
import { TitleService } from "./title.service";

describe("TitleService", () => {
  const view = { id: "t-1", posterKey: null };
  const stored = {
    id: "t-1",
    posterKey: "posters/titles/t-1/v1.webp",
    seasons: [
      { id: "s-1", posterKey: "posters/seasons/s-1/v1.webp", episodes: [{ id: "e-1" }] },
      { id: "s-2", posterKey: null, episodes: [] },
    ],
  };

  let service: TitleService;
  let titles: { findAssets: jest.Mock; delete: jest.Mock; findOne: jest.Mock };
  let images: { deleteStoredImage: jest.Mock };
  let videos: { removeTitleVideos: jest.Mock };
  let calls: string[];

  beforeEach(async () => {
    calls = [];
    titles = {
      findAssets: jest.fn().mockImplementation(() => {
        calls.push("read");
        return Promise.resolve(stored);
      }),
      delete: jest.fn().mockImplementation(() => {
        calls.push("row");
        return Promise.resolve(view);
      }),
      findOne: jest.fn().mockResolvedValue(view),
    };
    images = {
      deleteStoredImage: jest.fn().mockImplementation(() => {
        calls.push("image");
        return Promise.resolve();
      }),
    };
    videos = {
      removeTitleVideos: jest.fn().mockImplementation(() => {
        calls.push("videos");
        return Promise.resolve();
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TitleService,
        { provide: TitleRepository, useValue: titles },
        { provide: ImageService, useValue: images },
        { provide: VideoService, useValue: videos },
      ],
    }).compile();

    service = moduleRef.get(TitleService);
  });

  it("should remove the title's videos and every poster, after its row is gone", async () => {
    await expect(service.delete("t-1")).resolves.toBe(view);

    expect(videos.removeTitleVideos).toHaveBeenCalledWith(stored);
    expect(images.deleteStoredImage.mock.calls.map(([key]) => key).sort()).toEqual([
      null,
      "posters/seasons/s-1/v1.webp",
      "posters/titles/t-1/v1.webp",
    ]);
    expect(calls.slice(0, 2)).toEqual(["read", "row"]);
  });

  it("should remove no file when the row could not be deleted", async () => {
    titles.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("t-1")).rejects.toThrow("not found");
    expect(videos.removeTitleVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });

  it("should answer 404 and touch neither the row nor a file when the title is not there", async () => {
    titles.findAssets.mockResolvedValue(null);

    await expect(service.delete("t-1")).rejects.toThrow(NotFoundException);
    expect(titles.delete).not.toHaveBeenCalled();
    expect(videos.removeTitleVideos).not.toHaveBeenCalled();
    expect(images.deleteStoredImage).not.toHaveBeenCalled();
  });

  it("should read through the repository", async () => {
    await service.findOne("t-1", "en", "viewer-1");

    expect(titles.findOne).toHaveBeenCalledWith("t-1", "en", "viewer-1");
  });
});
