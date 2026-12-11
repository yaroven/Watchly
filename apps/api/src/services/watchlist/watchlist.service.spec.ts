import { Title } from "@models/title.model";
import { Test } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import { WatchlistRepository } from "@repositories/watchlist.repository";
import { TitleWithCatalogueRelations } from "../title/title.types";
import { WatchlistService } from "./watchlist.service";

describe("WatchlistService", () => {
  let service: WatchlistService;
  let watchlist: { findTitles: jest.Mock };

  const voted = (id: string) =>
    new Title(
      {
        id,
        genres: [],
        ratings: [{ score: 6 }],
        reactions: [{ type: ReactionType.LIKE }],
        watchlistEntries: [{ id: "w-1" }],
      } as unknown as TitleWithCatalogueRelations,
      "viewer-1",
      "en",
    );

  beforeEach(async () => {
    watchlist = { findTitles: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [WatchlistService, { provide: WatchlistRepository, useValue: watchlist }],
    }).compile();

    service = moduleRef.get(WatchlistService);
  });

  it("should answer the page as cards, so no card shows the viewer's vote", async () => {
    watchlist.findTitles.mockResolvedValue({ items: [voted("title-a")], totalCount: 3 });

    const { items, totalCount } = await service.findTitles("viewer-1", { page: 1 }, "en");

    expect(watchlist.findTitles).toHaveBeenCalledWith("viewer-1", { page: 1 }, "en");
    expect(items[0].engagement.viewer).toEqual({ score: 6, inWatchlist: true });
    expect(totalCount).toBe(3);
  });
});
