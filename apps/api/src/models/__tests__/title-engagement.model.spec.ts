import { ReactionType } from "@prisma/client";
import { EngagementRelations } from "@services/title/title.types";
import { TitleEngagement } from "../title-engagement.model";

describe("TitleEngagement", () => {
  const rows = {
    engagement: { titleId: "t-1", avgScore: 7.25, ratingCount: 4, watchlistCount: 2 },
    counters: { likes: 5, dislikes: 1, commentCount: 3 },
    ratings: [{ score: 8 }],
    reactions: [{ type: ReactionType.LIKE }],
    watchlistEntries: [{ id: "w-1" }],
  } as unknown as EngagementRelations;

  it("should count from both cached rows, rounding the average to one decimal", () => {
    expect({ ...new TitleEngagement(rows, null) }).toEqual({
      averageScore: 7.3,
      ratingCount: 4,
      likes: 5,
      dislikes: 1,
      watchlistCount: 2,
      commentCount: 3,
      viewer: null,
    });
  });

  it("should count nothing, with no average, for a title with no cached rows yet", () => {
    expect({ ...new TitleEngagement({}, null) }).toEqual({
      averageScore: null,
      ratingCount: 0,
      likes: 0,
      dislikes: 0,
      watchlistCount: 0,
      commentCount: 0,
      viewer: null,
    });
  });

  it("should hand the viewer their own score, vote and watchlist state", () => {
    expect(new TitleEngagement(rows, "viewer-1").viewer).toEqual({
      score: 8,
      reaction: ReactionType.LIKE,
      inWatchlist: true,
    });
  });

  it("should answer an empty viewer block, not null, for a viewer who has done nothing", () => {
    expect(new TitleEngagement({}, "viewer-1").viewer).toEqual({
      score: null,
      reaction: null,
      inWatchlist: false,
    });
  });

  it("should answer no viewer block for an anonymous read, whatever rows came along", () => {
    expect(new TitleEngagement(rows, null).viewer).toBeNull();
  });

  describe("withoutVote", () => {
    it("should drop the viewer's vote and keep everything else", () => {
      const card = TitleEngagement.withoutVote(new TitleEngagement(rows, "viewer-1"));

      expect(card.viewer).toEqual({ score: 8, inWatchlist: true });
      expect(card.likes).toBe(5);
    });

    it("should keep an anonymous viewer as null", () => {
      expect(TitleEngagement.withoutVote(new TitleEngagement(rows, null)).viewer).toBeNull();
    });
  });
});
