import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../services/prisma/prisma.service";
import { WatchlistRepository } from "../watchlist.repository";

describe("WatchlistRepository", () => {
  let service: WatchlistRepository;
  let prismaMock: {
    watchlistItem: { findMany: jest.Mock; count: jest.Mock };
  };

  const viewerId = "viewer-1";

  beforeEach(async () => {
    prismaMock = {
      watchlistItem: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [WatchlistRepository, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = module.get(WatchlistRepository);
  });

  afterEach(() => jest.clearAllMocks());

  describe("findTitleIds", () => {
    it("should page in a fixed order even when two rows were added in the same instant", async () => {
      await service.findTitleIds(viewerId, {});

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      );
    });

    it("should answer the ids in the order the page gave them, with the full count", async () => {
      prismaMock.watchlistItem.findMany.mockResolvedValue([
        { titleId: "title-b" },
        { titleId: "title-a" },
      ]);
      prismaMock.watchlistItem.count.mockResolvedValue(7);

      const result = await service.findTitleIds(viewerId, { page: 1, limit: 2 });

      expect(result).toEqual({ titleIds: ["title-b", "title-a"], totalCount: 7 });
    });

    it("should skip to the requested page", async () => {
      await service.findTitleIds(viewerId, { page: 3, limit: 5 });

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 }),
      );
    });

    it("should scope the id page to the viewer and exclude orphaned rows", async () => {
      await service.findTitleIds(viewerId, {});

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: viewerId, title: { is: {} } } }),
      );
      expect(prismaMock.watchlistItem.count).toHaveBeenCalledWith({
        where: { userId: viewerId, title: { is: {} } },
      });
    });
  });
});
