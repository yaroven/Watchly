import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { Prisma } from "@prisma/client";
import { FilterRule } from "../../common/pagination/filter-rule.enum";
import { PrismaService } from "../prisma/prisma.service";
import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { EpisodeService } from "./episode.service";

describe("EpisodeService", () => {
  let service: EpisodeService;
  let prismaMock: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EpisodeService,
        {
          provide: PrismaService,
          useValue: {
            episode: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            season: {
              findMany: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
                Promise.resolve(where.id.in.map((id) => ({ id }))),
              ),
            },
          },
        },
      ],
    }).compile();

    service = module.get<EpisodeService>(EpisodeService);
    prismaMock = module.get(PrismaService) as jest.Mocked<PrismaService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    const createData = { seasonId: "season-1", number: 1, name: "Episode 1", description: "Desc" };

    describe("should create and return the episode", () => {
      it("if the episode does not already exist", async () => {
        const createdEpisode = { id: "episode-1", ...createData };
        (prismaMock.episode.create as jest.Mock).mockResolvedValue(createdEpisode);

        const result = await service.create(createData as any);

        expect(prismaMock.episode.create).toHaveBeenCalledWith({ data: createData });
        expect(result).toEqual({ ...createdEpisode, content: { locale: "en", fallback: false } });
      });
    });

    describe("should throw BadRequestException instead of the raw Prisma error", () => {
      it("if an episode with the same number already exists in the season", async () => {
        (prismaMock.episode.create as jest.Mock).mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
            code: "P2002",
            clientVersion: "test",
          }),
        );

        const action = service.create(createData as any);

        await expect(action).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe("create, with a season that does not exist", () => {
    it("should refuse with 400 before writing anything", async () => {
      (prismaMock.season.findMany as jest.Mock).mockResolvedValue([]);

      const action = service.create({ seasonId: "gone", number: 1 } as never);

      await expect(action).rejects.toThrow(BadRequestException);
      await expect(action).rejects.toThrow("Season not found: gone");
      expect(prismaMock.episode.create).not.toHaveBeenCalled();
    });
  });

  describe("findAll", () => {
    describe("should return episodes for the season", () => {
      it("if a seasonId filter is provided", async () => {
        const episodes = [{ id: "episode-1" }, { id: "episode-2" }];
        (prismaMock.episode.findMany as jest.Mock).mockResolvedValue(episodes);

        const result = await service.findAll("en", [
          { property: "seasonId", rule: FilterRule.EQ, value: "season-1" },
        ]);

        expect(prismaMock.episode.findMany).toHaveBeenCalledWith({
          where: { seasonId: "season-1" },
          orderBy: { number: "asc" },
        });
        expect(result).toEqual(
          episodes.map((episode) => ({ ...episode, content: { locale: "en", fallback: false } })),
        );
      });
    });

    describe("should return all episodes", () => {
      it("if no filters are provided", async () => {
        const episodes = [{ id: "episode-1" }, { id: "episode-2" }];
        (prismaMock.episode.findMany as jest.Mock).mockResolvedValue(episodes);

        const result = await service.findAll("en");

        expect(prismaMock.episode.findMany).toHaveBeenCalledWith({
          where: {},
          orderBy: { number: "asc" },
        });
        expect(result).toEqual(
          episodes.map((episode) => ({ ...episode, content: { locale: "en", fallback: false } })),
        );
      });
    });
  });

  describe("findOneDetailed", () => {
    describe("should return the detailed episode", () => {
      it("if the episode is found", async () => {
        const episode = { id: "episode-1" };
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(episode);

        const result = await service.findOneDetailed("episode-1");

        expect(prismaMock.episode.findUnique).toHaveBeenCalledWith({
          where: { id: "episode-1" },
          include: { season: { include: { title: true } } },
        });
        expect(result).toEqual(episode);
      });
    });
  });

  describe("findOne", () => {
    describe("should return the episode", () => {
      it("if the episode exists", async () => {
        const episode = { id: "episode-1" };
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(episode);

        const result = await service.findOne("episode-1", "en");

        expect(prismaMock.episode.findUnique).toHaveBeenCalledWith({ where: { id: "episode-1" } });
        expect(result).toEqual({ ...episode, content: { locale: "en", fallback: false } });
      });
    });

    describe("should return null", () => {
      it("if the episode does not exist", async () => {
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(null);

        const result = await service.findOne("non-existent", "en");

        expect(prismaMock.episode.findUnique).toHaveBeenCalledWith({
          where: { id: "non-existent" },
        });
        expect(result).toBeNull();
      });
    });
  });

  describe("update", () => {
    const updateData = { number: 2, name: "New Name", description: "New Desc" };

    describe("should throw NotFoundException", () => {
      it("if the episode does not exist", async () => {
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(null);

        const action = service.update("non-existent", updateData);

        await expect(action).rejects.toThrow(NotFoundException);
      });
    });

    describe("should update and return the episode", () => {
      it("if the episode exists and the number is available", async () => {
        const episode = { id: "episode-1", seasonId: "season-1" };
        const updatedEpisode = { ...episode, ...updateData };
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(episode);
        (prismaMock.episode.update as jest.Mock).mockResolvedValue(updatedEpisode);

        const result = await service.update("episode-1", updateData);

        expect(prismaMock.episode.update).toHaveBeenCalledWith({
          where: { id: "episode-1" },
          data: updateData,
        });
        expect(result).toEqual({ ...updatedEpisode, content: { locale: "en", fallback: false } });
      });
    });

    describe("should throw BadRequestException instead of the raw Prisma error", () => {
      it("if the number is already taken by another episode of the season", async () => {
        const episode = { id: "episode-1", seasonId: "season-1" };
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(episode);
        (prismaMock.episode.update as jest.Mock).mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
            code: "P2002",
            clientVersion: "test",
          }),
        );

        const action = service.update("episode-1", updateData);

        await expect(action).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe("delete", () => {
    describe("should throw NotFoundException", () => {
      it("if the episode does not exist", async () => {
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(null);

        const action = service.delete("non-existent");

        await expect(action).rejects.toThrow(NotFoundException);
      });
    });

    describe("should delete the episode and clean up its related media", () => {
      it("if the episode exists", async () => {
        const episode = {
          id: "episode-1",
          seasonId: "season-1",
          season: { titleId: "title-1" },
        };
        (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(episode);
        (prismaMock.episode.delete as jest.Mock).mockResolvedValue(episode);

        const { view, stored } = await service.delete("episode-1");

        expect(stored).toEqual({ id: "episode-1", seasonId: "season-1", titleId: "title-1" });
        expect(prismaMock.episode.delete).toHaveBeenCalledWith({ where: { id: "episode-1" } });
        expect(view).toEqual({
          id: episode.id,
          seasonId: episode.seasonId,
          content: { locale: "en", fallback: false },
        });
      });
    });
  });

  describe("locate", () => {
    it("should answer 404 for an episode that does not exist", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.locate("non-existent")).rejects.toThrow(NotFoundException);
    });

    it("should place the episode under its season and title", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue({
        id: "episode-1",
        seasonId: "season-1",
        season: { titleId: "title-1" },
      });

      await expect(service.locate("episode-1")).resolves.toEqual({
        type: VideoType.EPISODE,
        titleId: "title-1",
        seasonId: "season-1",
        episodeId: "episode-1",
      });
    });
  });
  describe("localized content", () => {
    const englishRow = {
      id: "episode-1",
      name: "Pilot",
      description: "Where it starts.",
    };
    const ukrainian = { locale: "uk", name: "Пілот", description: "Звідки все починається." };

    it("should serve the Ukrainian translation for a uk read", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue({
        ...englishRow,
        translations: [ukrainian],
      });

      const result = await service.findOne("episode-1", "uk");

      expect(prismaMock.episode.findUnique).toHaveBeenCalledWith({
        where: { id: "episode-1" },
        include: { translations: { where: { locale: "uk" } } },
      });
      expect(result).toMatchObject({
        name: "Пілот",
        description: "Звідки все починається.",
        content: { locale: "uk", fallback: false },
      });
    });

    it("should fall back to English and say so when a uk read finds no translation", async () => {
      (prismaMock.episode.findMany as jest.Mock).mockResolvedValue([
        { ...englishRow, translations: [ukrainian] },
        { ...englishRow, id: "episode-2", name: "Finale", translations: [] },
      ]);

      const result = await service.findAll("uk");

      expect(result.map((item) => [item.name, item.content])).toEqual([
        ["Пілот", { locale: "uk", fallback: false }],
        ["Finale", { locale: "en", fallback: true }],
      ]);
    });

    it("should serve English with no include for an en read", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue(englishRow);

      const result = await service.findOne("episode-1", "en");

      expect(prismaMock.episode.findUnique).toHaveBeenCalledWith({ where: { id: "episode-1" } });
      expect(result).toMatchObject({ name: "Pilot", content: { locale: "en", fallback: false } });
    });

    it("should answer an update in English even when the episode is translated", async () => {
      (prismaMock.episode.findUnique as jest.Mock).mockResolvedValue({
        id: "episode-1",
        seasonId: "season-1",
      });
      (prismaMock.episode.update as jest.Mock).mockResolvedValue({
        ...englishRow,
        translations: [ukrainian],
      });

      const result = await service.update("episode-1", {
        number: 1,
        name: "Pilot",
        description: "Where it starts.",
      });

      expect(result).toMatchObject({ name: "Pilot", content: { locale: "en", fallback: false } });
    });
  });
});
