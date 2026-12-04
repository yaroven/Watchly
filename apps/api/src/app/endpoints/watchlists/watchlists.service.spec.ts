import { Title } from "@models/title.model";
import { Test, TestingModule } from "@nestjs/testing";
import { ImageService } from "@services/image/image.service";
import { TitleEngagementService } from "@services/title/title-engagement.service";
import { TitleWithCatalogueRelations } from "@services/title/title.types";
import { WatchlistService } from "@services/watchlist/watchlist.service";
import { WatchlistsService } from "./watchlists.service";

describe("WatchlistsService", () => {
  let service: WatchlistsService;
  let watchlistServiceMock: { findTitles: jest.Mock };
  let engagementServiceMock: { addToWatchlist: jest.Mock; removeFromWatchlist: jest.Mock };

  const viewerId = "viewer-1";
  const titleId = "title-a";

  beforeEach(async () => {
    watchlistServiceMock = {
      findTitles: jest.fn().mockResolvedValue({ items: [], totalCount: 0 }),
    };
    engagementServiceMock = {
      addToWatchlist: jest.fn().mockResolvedValue({ watchlistCount: 1 }),
      removeFromWatchlist: jest.fn().mockResolvedValue({ watchlistCount: 0 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WatchlistsService,
        { provide: WatchlistService, useValue: watchlistServiceMock },
        { provide: TitleEngagementService, useValue: engagementServiceMock },
        {
          provide: ImageService,
          useValue: {
            toPublicUrl: (key: string | null) => (key ? `https://cdn.test/${key}` : null),
            deleteStoredImage: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(WatchlistsService);
  });

  afterEach(() => jest.clearAllMocks());

  const card = (id: string, posterKey: string | null = null) =>
    new Title(
      {
        id,
        posterKey,
        genres: [],
        engagement: { titleId: id, avgScore: null, ratingCount: 0, watchlistCount: 1 },
        ratings: [{ score: 6 }],
        watchlistEntries: [{ id: "w-1" }],
      } as unknown as TitleWithCatalogueRelations,
      "viewer-1",
      "en",
    ).asCard();

  describe("findAll", () => {
    it("should ask for the viewer's page in the requested locale", async () => {
      await service.findAll(viewerId, { page: 2, limit: 5 }, "uk");

      expect(watchlistServiceMock.findTitles).toHaveBeenCalledWith(
        viewerId,
        { page: 2, limit: 5 },
        "uk",
      );
    });

    it("should answer each card with its poster as a url, keeping the order and the count", async () => {
      watchlistServiceMock.findTitles.mockResolvedValue({
        items: [card("title-b", "posters/titles/b/v1.webp"), card("title-a")],
        totalCount: 7,
      });

      const result = await service.findAll(viewerId, {}, "uk");

      expect(result.totalCount).toBe(7);
      expect(result.items.map((item) => [item.id, item.posterUrl])).toEqual([
        ["title-b", "https://cdn.test/posters/titles/b/v1.webp"],
        ["title-a", null],
      ]);
      expect(result.items[0]).not.toHaveProperty("posterKey");
    });
  });

  describe("add", () => {
    it("should put the title on the viewer's list and answer with the engagement block", async () => {
      const result = await service.add(titleId, viewerId);

      expect(engagementServiceMock.addToWatchlist).toHaveBeenCalledWith(titleId, viewerId);
      expect(result).toEqual({ watchlistCount: 1 });
    });
  });

  describe("remove", () => {
    it("should take the title off the viewer's list and answer with the engagement block", async () => {
      const result = await service.remove(titleId, viewerId);

      expect(engagementServiceMock.removeFromWatchlist).toHaveBeenCalledWith(titleId, viewerId);
      expect(result).toEqual({ watchlistCount: 0 });
    });
  });
});
