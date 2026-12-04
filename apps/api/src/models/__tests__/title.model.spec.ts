import { TitleWithCatalogueRelations } from "../../services/title/title.types";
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

  describe("withoutEngagement", () => {
    it("should answer no poster, as the create and delete responses always have", () => {
      expect(Title.withoutEngagement(row).posterKey).toBeNull();
    });

    it("should answer an engagement block with nothing counted and nobody's vote", () => {
      expect(Title.withoutEngagement(row).engagement).toMatchObject({
        ratingCount: 0,
        likes: 0,
        viewer: { score: null, reaction: null, inWatchlist: false },
      });
    });

    it("should build its genres and external ratings as models too, keeping only their own fields", () => {
      const title = Title.withoutEngagement(row);

      expect(title.genres[0]).toMatchObject({ id: "g-1", name: "Sci-Fi" });
      expect(title.externalRatings[0]).toEqual({
        source: "IMDB",
        rating: 8.7,
        votesCount: 2000000,
      });
    });
  });

  describe("withPublicUrls", () => {
    const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);
    const engagement = Title.withoutEngagement(row).engagement;

    it("should answer the poster as a url and drop the key", () => {
      const published = new Title(row, engagement, "en").withPublicUrls(toUrl);

      expect(published).not.toBeInstanceOf(Title);
      expect(published.posterUrl).toBe("https://cdn.test/posters/titles/t-1/v1.webp");
      expect(published).not.toHaveProperty("posterKey");
    });

    it("should keep the engagement it was built with, so a card stays without a vote", () => {
      const published = new Title(row, engagement, "en").withPublicUrls(toUrl);

      expect(published.engagement).toBe(engagement);
    });
  });
});
