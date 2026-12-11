import { CastCredit as PrismaCastCredit, Title as PrismaTitle } from "@prisma/client";
import { FilmographyCredit } from "../filmography-credit.model";

describe("FilmographyCredit", () => {
  const row = {
    id: "c-1",
    titleId: "t-1",
    artistId: "a-1",
    character: "Neo",
    order: 0,
    title: { id: "t-1", name: "The Matrix", posterKey: "posters/titles/t-1/v1.webp" },
  } as unknown as PrismaCastCredit & { title: PrismaTitle };
  const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

  it("should name the title and the role, and nothing else of either", () => {
    expect({ ...new FilmographyCredit(row) }).toEqual({
      titleId: "t-1",
      name: "The Matrix",
      posterKey: "posters/titles/t-1/v1.webp",
      character: "Neo",
    });
  });

  describe("withPublicUrls", () => {
    it("should answer the title's poster as a url and drop the key", () => {
      const published = new FilmographyCredit(row).withPublicUrls(toUrl);

      expect(published).not.toBeInstanceOf(FilmographyCredit);
      expect(published.posterUrl).toBe("https://cdn.test/posters/titles/t-1/v1.webp");
      expect(published).not.toHaveProperty("posterKey");
    });

    it("should answer no url for a title without a poster", () => {
      const noPoster = { ...row, title: { ...row.title, posterKey: null } };

      expect(new FilmographyCredit(noPoster).withPublicUrls(toUrl).posterUrl).toBeNull();
    });
  });
});
