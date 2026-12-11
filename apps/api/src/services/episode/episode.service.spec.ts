import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { EpisodeRepository } from "@repositories/episode.repository";
import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { SeasonService } from "../season/season.service";
import { VideoService } from "../video/video.service";
import { EpisodeService } from "./episode.service";

describe("EpisodeService", () => {
  const view = { id: "e-1", seasonId: "s-1" };
  const stored = { id: "e-1", seasonId: "s-1", season: { titleId: "t-1" } };

  let service: EpisodeService;
  let seasons: { findMissing: jest.Mock };
  let episodes: {
    create: jest.Mock;
    findOne: jest.Mock;
    findOneDetailed: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let videos: { removeEpisodeVideo: jest.Mock };
  let calls: string[];

  beforeEach(async () => {
    calls = [];
    seasons = { findMissing: jest.fn().mockResolvedValue([]) };
    episodes = {
      create: jest.fn().mockResolvedValue(view),
      findOne: jest.fn().mockResolvedValue(view),
      update: jest.fn().mockResolvedValue(view),
      findOneDetailed: jest.fn().mockImplementation(() => {
        calls.push("read");
        return Promise.resolve(stored);
      }),
      delete: jest.fn().mockImplementation(() => {
        calls.push("row");
        return Promise.resolve(view);
      }),
    };
    videos = {
      removeEpisodeVideo: jest.fn().mockImplementation(() => {
        calls.push("video");
        return Promise.resolve();
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        EpisodeService,
        { provide: EpisodeRepository, useValue: episodes },
        { provide: SeasonService, useValue: seasons },
        { provide: VideoService, useValue: videos },
      ],
    }).compile();

    service = moduleRef.get(EpisodeService);
  });

  it("should remove the episode's video where it lives, after its row is gone", async () => {
    await expect(service.delete("e-1")).resolves.toBe(view);

    expect(videos.removeEpisodeVideo).toHaveBeenCalledWith(stored);
    expect(calls).toEqual(["read", "row", "video"]);
  });

  it("should remove no video when the row could not be deleted", async () => {
    episodes.delete.mockRejectedValue(new Error("not found"));

    await expect(service.delete("e-1")).rejects.toThrow("not found");
    expect(videos.removeEpisodeVideo).not.toHaveBeenCalled();
  });

  it("should answer 404 and touch neither the row nor the video when the episode is not there", async () => {
    episodes.findOneDetailed.mockResolvedValue(null);

    await expect(service.delete("e-1")).rejects.toThrow(NotFoundException);
    expect(episodes.delete).not.toHaveBeenCalled();
    expect(videos.removeEpisodeVideo).not.toHaveBeenCalled();
  });

  describe("update", () => {
    const data = { number: 1, name: "Pilot", description: "Where it starts." };

    it("should write through the repository when the episode is there", async () => {
      await expect(service.update("e-1", data)).resolves.toBe(view);
      expect(episodes.update).toHaveBeenCalledWith("e-1", data);
    });

    it("should answer 404 and write nothing when the episode is not there", async () => {
      episodes.findOne.mockResolvedValue(null);

      await expect(service.update("e-1", data)).rejects.toThrow(NotFoundException);
      expect(episodes.update).not.toHaveBeenCalled();
    });
  });

  describe("locate", () => {
    it("should place the episode under its season and title", async () => {
      await expect(service.locate("e-1")).resolves.toEqual({
        type: VideoType.EPISODE,
        titleId: "t-1",
        seasonId: "s-1",
        episodeId: "e-1",
      });
    });

    it("should answer 404 for an episode that is not there", async () => {
      episodes.findOneDetailed.mockResolvedValue(null);

      await expect(service.locate("e-1")).rejects.toThrow(NotFoundException);
    });
  });

  describe("create", () => {
    it("should refuse with 400 a season that does not exist, before writing", async () => {
      seasons.findMissing.mockResolvedValue(["gone"]);

      const action = service.create({ seasonId: "gone", number: 1 } as never);

      await expect(action).rejects.toThrow(BadRequestException);
      await expect(action).rejects.toThrow("Season not found: gone");
      expect(seasons.findMissing).toHaveBeenCalledWith(["gone"]);
      expect(episodes.create).not.toHaveBeenCalled();
    });

    it("should write once the season is there", async () => {
      await expect(service.create({ seasonId: "s-1", number: 1 } as never)).resolves.toBe(view);
    });
  });
});
