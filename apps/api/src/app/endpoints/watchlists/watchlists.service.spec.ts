import { Test, TestingModule } from "@nestjs/testing";
import { Title } from "../../../models/title.model";
import { ImageService } from "../../../services/image/image.service";
import { TitleEngagementService } from "../../../services/title/title-engagement.service";
import { TitleService } from "../../../services/title/title.service";
import { TitleWithCatalogueRelations } from "../../../services/title/title.types";
import { WatchlistService } from "../../../services/watchlist/watchlist.service";
import { WatchlistsService } from "./watchlists.service";

describe("WatchlistsService", () => {
  let service: WatchlistsService;
  let watchlistServiceMock: { findTitleIds: jest.Mock };
  let titleServiceMock: { findManyByIds: jest.Mock };
  let engagementServiceMock: { addToWatchlist: jest.Mock; removeFromWatchlist: jest.Mock };

  const viewerId = "viewer-1";
  const titleId = "title-a";

  beforeEach(async () => {
    watchlistServiceMock = {
      findTitleIds: jest.fn().mockResolvedValue({ titleIds: [], totalCount: 0 }),
    };
    titleServiceMock = { findManyByIds: jest.fn().mockResolvedValue([]) };
    engagementServiceMock = {
      addToWatchlist: jest.fn().mockResolvedValue({ watchlistCount: 1 }),
      removeFromWatchlist: jest.fn().mockResolvedValue({ watchlistCount: 0 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WatchlistsService,
        { provide: WatchlistService, useValue: watchlistServiceMock },
        { provide: TitleService, useValue: titleServiceMock },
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

  const card = (id: string) =>
    new Title(
      { id, posterKey: null, genres: [] } as unknown as TitleWithCatalogueRelations,
      {
        averageScore: null,
        ratingCount: 0,
        likes: 0,
        dislikes: 0,
        watchlistCount: 1,
        commentCount: 0,
        viewer: { score: 6, inWatchlist: true },
      },
      "en",
    );

  const watchlistPage = (titleIds: string[], totalCount: number) => {
    watchlistServiceMock.findTitleIds.mockResolvedValue({ titleIds, totalCount });
  };

  describe("findAll", () => {
    it("should ask for the viewer's page with the defaults filled in", async () => {
      await service.findAll(viewerId, {}, "uk");

      expect(watchlistServiceMock.findTitleIds).toHaveBeenCalledWith(viewerId, {
        page: 1,
        limit: 10,
      });
    });

    it("should return the titles in the order the watchlist gave them, not the database's", async () => {
      watchlistPage(["title-b", "title-a"], 2);
      titleServiceMock.findManyByIds.mockResolvedValue([card("title-a"), card("title-b")]);

      const result = await service.findAll(viewerId, {}, "uk");

      expect(result.items.map((item) => item.id)).toEqual(["title-b", "title-a"]);
      expect(result.totalCount).toBe(2);
    });

    it("should forward the viewer, or every row renders as unsaved", async () => {
      watchlistPage(["title-a"], 1);

      await service.findAll(viewerId, {}, "uk");

      expect(titleServiceMock.findManyByIds).toHaveBeenCalledWith(["title-a"], viewerId, "uk");
    });

    it("should drop a title that no longer exists, and not count it either", async () => {
      watchlistPage(["title-a", "gone"], 2);
      titleServiceMock.findManyByIds.mockResolvedValue([card("title-a")]);

      const result = await service.findAll(viewerId, {}, "uk");

      expect(result.items.map((item) => item.id)).toEqual(["title-a"]);
      expect(result.totalCount).toBe(1);
    });

    it("should not ask for titles at all for an empty watchlist", async () => {
      watchlistPage([], 0);

      const result = await service.findAll(viewerId, {}, "uk");

      expect(result).toEqual({ items: [], totalCount: 0 });
      expect(titleServiceMock.findManyByIds).not.toHaveBeenCalled();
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
