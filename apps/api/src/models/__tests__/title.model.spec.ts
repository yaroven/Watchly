import { TitleWithCatalogueRelations } from "@services/title/title.types";
import { Title } from "../title.model";

describe("Title", () => {
  const row = {
    id: "t-1",
    name: "The Matrix",
    description: "Wake up",
    posterKey: "posters/titles/t-1/v1.webp",
    genres: [{ id: "g-1", name: "Sci-Fi" }],
    externalRatings: [{ source: "IMDB", rating: 8.7, votesCount: 2000000, id: "r-1" }],
  } as unknown as TitleWithCatalogueRelations;

  const read = {
    ...row,
    engagement: { titleId: "t-1", avgScore: 7.25, ratingCount: 4, watchlistCount: 2 },
    counters: { likes: 5, dislikes: 1, commentCount: 3 },
    ratings: [{ score: 8 }],
    reactions: [{ type: "LIKE" }],
    watchlistEntries: [{ id: "w-1" }],
  } as never;

  describe("engagement", () => {
    it("should count from the cached rows it was read with", () => {
      expect(new Title(read, "viewer-1", "en").engagement).toMatchObject({
        averageScore: 7.3,
        ratingCount: 4,
        watchlistCount: 2,
        likes: 5,
        dislikes: 1,
        commentCount: 3,
      });
    });

    it("should hand the viewer their own score, vote and watchlist state", () => {
      expect(new Title(read, "viewer-1", "en").engagement.viewer).toEqual({
        score: 8,
        reaction: "LIKE",
        inWatchlist: true,
      });
    });

    it("should answer no viewer block for an anonymous read", () => {
      expect(new Title(read, null, "en").engagement.viewer).toBeNull();
    });

    it("should count nothing for a row read without its engagement, as a write answers", () => {
      expect(new Title(row, null, "en").engagement).toEqual({
        averageScore: null,
        ratingCount: 0,
        likes: 0,
        dislikes: 0,
        watchlistCount: 0,
        commentCount: 0,
        viewer: null,
      });
    });
  });

  it("should build its genres and external ratings as models too, keeping only their own fields", () => {
    const title = new Title(row, null, "en");

    expect(title.genres[0]).toMatchObject({ id: "g-1", name: "Sci-Fi" });
    expect(title.externalRatings[0]).toEqual({
      source: "IMDB",
      rating: 8.7,
      votesCount: 2000000,
    });
  });

  describe("withoutPoster", () => {
    it("should answer the title without its poster, leaving the original untouched", () => {
      const title = new Title(read, "viewer-1", "en");
      const deleted = title.withoutPoster();

      expect(deleted.posterKey).toBeNull();
      expect(deleted).toBeInstanceOf(Title);
      expect(deleted.engagement).toBe(title.engagement);
      expect(title.posterKey).toBe("posters/titles/t-1/v1.webp");
    });
  });

  describe("withPublicUrls", () => {
    const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

    it("should answer the poster as a url and drop the key", () => {
      const published = new Title(row, null, "en").withPublicUrls(toUrl);

      expect(published).not.toBeInstanceOf(Title);
      expect(published.posterUrl).toBe("https://cdn.test/posters/titles/t-1/v1.webp");
      expect(published).not.toHaveProperty("posterKey");
    });

    it("should keep the engagement it was built with, so a card stays without a vote", () => {
      const card = new Title(read, "viewer-1", "en").asCard();

      expect(card.withPublicUrls(toUrl).engagement).toBe(card.engagement);
    });
  });

  describe("asCard", () => {
    it("should drop the viewer's vote, since no card shows one", () => {
      expect(new Title(read, "viewer-1", "en").asCard().engagement.viewer).toEqual({
        score: 8,
        inWatchlist: true,
      });
    });

    it("should keep an anonymous viewer as null rather than an empty block", () => {
      expect(new Title(read, null, "en").asCard().engagement.viewer).toBeNull();
    });

    it("should stay a Title with every other field, leaving the original untouched", () => {
      const title = new Title(read, "viewer-1", "en");
      const card = title.asCard();

      expect(card).toBeInstanceOf(Title);
      expect(card.withPublicUrls(() => "url").posterUrl).toBe("url");
      expect(card.name).toBe("The Matrix");
      expect(title.engagement.viewer).toHaveProperty("reaction", "LIKE");
    });
  });
});
