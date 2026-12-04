import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { Prisma } from "@prisma/client";
import { FilterRule } from "../../common/pagination/filter-rule.enum";
import { PrismaService } from "../../services/prisma/prisma.service";
import { S3Service } from "../../services/s3/s3.service";
import { SeasonRepository } from "../season.repository";

describe("SeasonRepository", () => {
  let service: SeasonRepository;
  let prismaMock: jest.Mocked<PrismaService>;
  let s3ServiceMock: jest.Mocked<S3Service>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeasonRepository,
        {
          provide: PrismaService,
          useValue: {
            season: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            title: { findUnique: jest.fn().mockResolvedValue({ id: "title-1" }) },
          },
        },
        {
          provide: S3Service,
          useValue: {
            getReadPresignedUrl: jest.fn(),
            getUploadPresignedUrl: jest.fn(),
            deleteObject: jest.fn(),
            objectExists: jest.fn(),
            getPublicUrl: jest.fn((key: string) => `https://cdn.example.com/${key}`),
            deleteFolder: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SeasonRepository>(SeasonRepository);
    prismaMock = module.get(PrismaService) as jest.Mocked<PrismaService>;
    s3ServiceMock = module.get(S3Service) as jest.Mocked<S3Service>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    describe("should create and return the season", () => {
      it("if valid data is provided", async () => {
        const createData = {
          titleId: "title-1",
          number: 1,
          name: "Season 1",
          description: "Desc",
        };
        const createdSeason = { id: "season-1", posterKey: null, ...createData };
        (prismaMock.season.create as jest.Mock).mockResolvedValue(createdSeason);

        const result = await service.create(createData as any);

        expect(prismaMock.season.create).toHaveBeenCalledWith({ data: createData });
        expect(result).toEqual({
          ...createdSeason,
          posterKey: null,
          content: { locale: "en", fallback: false },
        });
      });
    });

    it("should answer 404 for a title that does not exist, before writing anything", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue(null);

      const action = service.create({ titleId: "gone", number: 1 } as any);

      await expect(action).rejects.toThrow(NotFoundException);
      expect(prismaMock.season.create).not.toHaveBeenCalled();
    });
  });

  describe("findAll", () => {
    describe("should return the matching seasons", () => {
      it("if a titleId filter is provided", async () => {
        const seasons = [
          { id: "season-1", posterKey: null },
          { id: "season-2", posterKey: null },
        ];
        (prismaMock.season.findMany as jest.Mock).mockResolvedValue(seasons);

        const result = await service.findAll("en", [
          { property: "titleId", rule: FilterRule.EQ, value: "title-1" },
        ]);

        expect(prismaMock.season.findMany).toHaveBeenCalledWith({
          where: { titleId: "title-1" },
          orderBy: { number: "asc" },
        });
        expect(result).toEqual(
          seasons.map((season) => ({
            ...season,
            posterKey: null,
            content: { locale: "en", fallback: false },
          })),
        );
      });

      it("if no filters are provided", async () => {
        const seasons = [
          { id: "season-1", posterKey: null },
          { id: "season-2", posterKey: null },
        ];
        (prismaMock.season.findMany as jest.Mock).mockResolvedValue(seasons);

        const result = await service.findAll("en");

        expect(prismaMock.season.findMany).toHaveBeenCalledWith({
          where: {},
          orderBy: { number: "asc" },
        });
        expect(result).toEqual(
          seasons.map((season) => ({
            ...season,
            posterKey: null,
            content: { locale: "en", fallback: false },
          })),
        );
      });
    });
  });

  describe("findOne", () => {
    describe("should return the season", () => {
      it("if the season exists", async () => {
        const season = { id: "season-1", posterKey: null };
        (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(season);

        const result = await service.findOne("season-1", "en");

        expect(prismaMock.season.findUnique).toHaveBeenCalledWith({
          where: { id: "season-1" },
        });
        expect(result).toEqual({
          ...season,
          posterKey: null,
          content: { locale: "en", fallback: false },
        });
      });
    });

    describe("should return null", () => {
      it("if the season does not exist", async () => {
        (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(null);

        const result = await service.findOne("non-existent", "en");

        expect(prismaMock.season.findUnique).toHaveBeenCalledWith({
          where: { id: "non-existent" },
        });
        expect(result).toBeNull();
      });
    });
  });

  describe("a season number already taken in the title", () => {
    const taken = () =>
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      });
    const data = { titleId: "title-1", number: 2, name: "S2", description: "D" };

    it("should answer 400 on create instead of leaking the Prisma error", async () => {
      (prismaMock.season.create as jest.Mock).mockRejectedValue(taken());

      await expect(service.create(data as any)).rejects.toThrow(
        "Season with number 2 already exists for this title",
      );
    });

    it("should answer 400 on update too", async () => {
      (prismaMock.season.update as jest.Mock).mockRejectedValue(taken());

      await expect(service.update("season-1", data as any)).rejects.toThrow(BadRequestException);
    });

    it("should let any other failure through as it is", async () => {
      (prismaMock.season.create as jest.Mock).mockRejectedValue(new Error("connection lost"));

      await expect(service.create(data as any)).rejects.toThrow("connection lost");
    });
  });

  describe("update, moving the season to a title that does not exist", () => {
    it("should answer 404 before writing anything", async () => {
      (prismaMock.title.findUnique as jest.Mock).mockResolvedValue(null);

      const action = service.update("season-1", { titleId: "gone", number: 1 } as any);

      await expect(action).rejects.toThrow(NotFoundException);
      expect(prismaMock.season.update).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("leaves the poster to its own routes", async () => {
      const season = { id: "season-1" };
      (prismaMock.season.update as jest.Mock).mockResolvedValue({ ...season, name: "New Title" });

      await service.update("season-1", {
        number: 1,
        name: "New Title",
        description: "Desc",
        titleId: "title-1",
      });

      expect(prismaMock.season.update).toHaveBeenCalledWith({
        where: { id: "season-1" },
        data: { number: 1, name: "New Title", description: "Desc", titleId: "title-1" },
      });
    });

    describe("should update the season without checking the poster url", () => {
      it("if the season exists and posterUrl is not provided", async () => {
        const season = { id: "season-1", posterKey: null };
        (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(season);
        (prismaMock.season.update as jest.Mock).mockResolvedValue({
          ...season,
          name: "New Title",
        });
        const updateData = {
          number: 1,
          name: "New Title",
          description: "Desc",
          titleId: "title-1",
        };

        const result = await service.update("season-1", updateData);

        expect(s3ServiceMock.getReadPresignedUrl).not.toHaveBeenCalled();
        expect(prismaMock.season.update).toHaveBeenCalledWith({
          where: { id: "season-1" },
          data: updateData,
        });
        expect(result).toEqual({
          ...season,
          name: "New Title",
          posterKey: null,
          content: { locale: "en", fallback: false },
        });
      });
    });
  });

  describe("findAssets", () => {
    it("should read the season with the episodes whose videos it owns", async () => {
      const season = {
        id: "season-1",
        titleId: "title-1",
        posterKey: "posters/seasons/season-1/v1.webp",
        episodes: [{ id: "episode-1" }, { id: "episode-2" }],
      };
      (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(season);

      await expect(service.findAssets("season-1")).resolves.toEqual(season);
      expect(prismaMock.season.findUnique).toHaveBeenCalledWith({
        where: { id: "season-1" },
        include: { episodes: true },
      });
    });

    it("should answer null for a season that is not there", async () => {
      (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findAssets("non-existent")).resolves.toBeNull();
    });
  });

  describe("delete", () => {
    it("should delete the row and answer it in English", async () => {
      const season = { id: "season-1", titleId: "title-1", posterKey: null };
      (prismaMock.season.delete as jest.Mock).mockResolvedValue(season);

      await expect(service.delete("season-1")).resolves.toEqual({
        ...season,
        content: { locale: "en", fallback: false },
      });
      expect(prismaMock.season.delete).toHaveBeenCalledWith({ where: { id: "season-1" } });
    });
  });
  describe("localized content", () => {
    const englishRow = {
      id: "season-1",
      name: "Pilot",
      description: "Where it starts.",
    };
    const ukrainian = { locale: "uk", name: "Пілот", description: "Звідки все починається." };

    it("should serve the Ukrainian translation for a uk read", async () => {
      (prismaMock.season.findUnique as jest.Mock).mockResolvedValue({
        ...englishRow,
        translations: [ukrainian],
      });

      const result = await service.findOne("season-1", "uk");

      expect(prismaMock.season.findUnique).toHaveBeenCalledWith({
        where: { id: "season-1" },
        include: { translations: { where: { locale: "uk" } } },
      });
      expect(result).toMatchObject({
        name: "Пілот",
        description: "Звідки все починається.",
        content: { locale: "uk", fallback: false },
      });
    });

    it("should fall back to English and say so when a uk read finds no translation", async () => {
      (prismaMock.season.findMany as jest.Mock).mockResolvedValue([
        { ...englishRow, translations: [ukrainian] },
        { ...englishRow, id: "season-2", name: "Finale", translations: [] },
      ]);

      const result = await service.findAll("uk");

      expect(result.map((item) => [item.name, item.content])).toEqual([
        ["Пілот", { locale: "uk", fallback: false }],
        ["Finale", { locale: "en", fallback: true }],
      ]);
    });

    it("should serve English with no include for an en read", async () => {
      (prismaMock.season.findUnique as jest.Mock).mockResolvedValue(englishRow);

      const result = await service.findOne("season-1", "en");

      expect(prismaMock.season.findUnique).toHaveBeenCalledWith({ where: { id: "season-1" } });
      expect(result).toMatchObject({ name: "Pilot", content: { locale: "en", fallback: false } });
    });

    it("should answer an update in English even when the season is translated", async () => {
      (prismaMock.season.update as jest.Mock).mockResolvedValue({
        ...englishRow,
        translations: [ukrainian],
      });

      const result = await service.update("season-1", {
        number: 1,
        name: "Pilot",
        description: "Where it starts.",
        titleId: "title-1",
      });

      expect(result).toMatchObject({ name: "Pilot", content: { locale: "en", fallback: false } });
    });
  });
});
