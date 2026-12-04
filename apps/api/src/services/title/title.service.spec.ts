import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { TitleRepository } from "@repositories/title.repository";
import { GenreService } from "../genre/genre.service";
import { ImageService } from "../image/image.service";
import { VideoService } from "../video/video.service";
import { TitleService } from "./title.service";

describe("TitleService", () => {
  const view = { id: "t-1", posterKey: null };
  const deleted = {
    id: "t-1",
    posterKey: "posters/titles/t-1/v1.webp",
    withoutPoster: jest.fn(() => view),
  };
  const stored = {
    id: "t-1",
    posterKey: "posters/titles/t-1/v1.webp",
    seasons: [
      { id: "s-1", posterKey: "posters/seasons/s-1/v1.webp", episodes: [{ id: "e-1" }] },
      { id: "s-2", posterKey: null, episodes: [] },
    ],
  };

  let service: TitleService;
  let titles: {
    exists: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    findAssets: jest.Mock;
    delete: jest.Mock;
    findOne: jest.Mock;
  };
  let genres: { findMissing: jest.Mock };
  let images: { deleteStoredImage: jest.Mock };
  let videos: { removeTitleVideos: jest.Mock };
  let calls: string[];

  beforeEach(async () => {
    calls = [];
    genres = { findMissing: jest.fn().mockResolvedValue([]) };
    titles = {
      exists: jest.fn().mockResolvedValue(true),
      create: jest.fn().mockResolvedValue(view),
      update: jest.fn().mockResolvedValue(view),
      findAssets: jest.fn().mockImplementation(() => {
        calls.push("read");
        return Promise.resolve(stored);
      }),
      delete: jest.fn().mockImplementation(() => {
        calls.push("row");
        return Promise.resolve(deleted);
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
        { provide: GenreService, useValue: genres },
        { provide: ImageService, useValue: images },
        { provide: VideoService, useValue: videos },
      ],
    }).compile();

    service = moduleRef.get(TitleService);
  });

  it("should remove the title's videos and every poster, after its row is gone", async () => {
    await expect(service.delete("t-1")).resolves.toBe(view);
    expect(deleted.withoutPoster).toHaveBeenCalled();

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

  describe("create", () => {
    it("should refuse unknown genres before creating anything", async () => {
      genres.findMissing.mockResolvedValue(["nope"]);

      const action = service.create({ name: "Title", genreIds: ["drama", "nope"] } as never);

      await expect(action).rejects.toThrow(BadRequestException);
      await expect(action).rejects.toThrow("Genres not found: nope");
      expect(genres.findMissing).toHaveBeenCalledWith(["drama", "nope"]);
      expect(titles.create).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("should answer 404 for a title that does not exist, before writing", async () => {
      titles.exists.mockResolvedValue(false);

      await expect(service.update("gone", { name: "New" } as never)).rejects.toThrow(
        NotFoundException,
      );
      expect(titles.update).not.toHaveBeenCalled();
    });

    it("should name the genres that do not exist, before writing", async () => {
      genres.findMissing.mockResolvedValue(["nope"]);

      const action = service.update("t-1", { genreIds: ["drama", "nope"] } as never);

      await expect(action).rejects.toThrow("Genres not found: nope");
      expect(titles.update).not.toHaveBeenCalled();
    });

    it("should report a missing title as not found even when its genres are bad too", async () => {
      titles.exists.mockResolvedValue(false);
      genres.findMissing.mockResolvedValue(["nope"]);

      await expect(service.update("gone", { genreIds: ["nope"] } as never)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should write once both checks pass", async () => {
      await expect(service.update("t-1", { name: "New" } as never, "viewer-1")).resolves.toBe(view);
      expect(titles.update).toHaveBeenCalledWith("t-1", { name: "New" }, "viewer-1");
    });
  });
});
