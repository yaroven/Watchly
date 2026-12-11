import { Title } from "@models/title.model";
import { Test, TestingModule } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import { PrismaService } from "@services/prisma/prisma.service";
import { WatchlistRepository } from "../watchlist.repository";

describe("WatchlistRepository", () => {
  let repository: WatchlistRepository;
  let prismaMock: {
    watchlistItem: { findMany: jest.Mock; count: jest.Mock };
  };

  const viewerId = "viewer-1";
  const saved = (id: string, title: Record<string, unknown> = {}) => ({
    titleId: id,
    title: { id, name: id, description: "", genres: [], ...title },
  });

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

    repository = module.get(WatchlistRepository);
  });

  afterEach(() => jest.clearAllMocks());

  describe("findTitles", () => {
    it("should page in a fixed order even when two rows were added in the same instant", async () => {
      await repository.findTitles(viewerId, {}, "en");

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      );
    });

    it("should answer the titles in the order the watchlist holds them, with the full count", async () => {
      prismaMock.watchlistItem.findMany.mockResolvedValue([saved("title-b"), saved("title-a")]);
      prismaMock.watchlistItem.count.mockResolvedValue(7);

      const { items, totalCount } = await repository.findTitles(viewerId, { limit: 2 }, "en");

      expect(items.map((title) => title.id)).toEqual(["title-b", "title-a"]);
      expect(items[0]).toBeInstanceOf(Title);
      expect(totalCount).toBe(7);
    });

    it("should skip to the requested page", async () => {
      await repository.findTitles(viewerId, { page: 3, limit: 5 }, "en");

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 }),
      );
    });

    it("should scope the page and the count to the viewer and exclude orphaned rows", async () => {
      await repository.findTitles(viewerId, {}, "en");

      expect(prismaMock.watchlistItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: viewerId, title: { is: {} } } }),
      );
      expect(prismaMock.watchlistItem.count).toHaveBeenCalledWith({
        where: { userId: viewerId, title: { is: {} } },
      });
    });

    it("should read each title with the owner's engagement, in the requested locale", async () => {
      await repository.findTitles(viewerId, {}, "uk");

      const [[args]] = prismaMock.watchlistItem.findMany.mock.calls as [
        [{ include: { title: { include: Record<string, unknown> } } }],
      ];
      expect(args.include.title.include).toMatchObject({
        engagement: true,
        counters: true,
        reactions: { where: { userId: viewerId } },
        translations: { where: { locale: "uk" } },
      });
    });

    it("should build the owner's viewer block from what it read", async () => {
      prismaMock.watchlistItem.findMany.mockResolvedValue([
        saved("title-a", {
          ratings: [{ score: 6 }],
          reactions: [{ type: ReactionType.LIKE }],
          watchlistEntries: [{ id: "w-1" }],
        }),
      ]);

      const { items } = await repository.findTitles(viewerId, {}, "en");

      expect(items[0].engagement.viewer).toEqual({
        score: 6,
        reaction: ReactionType.LIKE,
        inWatchlist: true,
      });
    });

    it("should serve a translated title in the requested language and fall back to English", async () => {
      prismaMock.watchlistItem.findMany.mockResolvedValue([
        saved("title-1", {
          name: "Spirited Away",
          translations: [{ locale: "uk", name: "Віднесені привидами", description: "Опис" }],
        }),
        saved("title-2", { name: "Akira", translations: [] }),
      ]);

      const { items } = await repository.findTitles(viewerId, {}, "uk");

      expect(items.map((title) => [title.name, title.content.fallback])).toEqual([
        ["Віднесені привидами", false],
        ["Akira", true],
      ]);
    });
  });
});
