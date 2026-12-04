import { SeasonWithTranslations } from "../../services/season/season.types";
import { Season } from "../season.model";

describe("Season", () => {
  const row = {
    id: "s-1",
    createdAt: new Date(0),
    updatedAt: new Date(1),
    number: 1,
    name: "Book One",
    description: "Water",
    posterKey: "posters/seasons/s-1/v1.webp",
    titleId: "t-1",
    translations: [{ locale: "uk", name: "Книга перша", description: "Вода" }],
  } as unknown as SeasonWithTranslations;
  const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

  it("should answer in the requested language when there is a translation", () => {
    const season = new Season(row, "uk");

    expect(season.name).toBe("Книга перша");
    expect(season.content).toEqual({ locale: "uk", fallback: false });
  });

  it("should fall back to English and say so", () => {
    expect(new Season({ ...row, translations: [] }, "uk").content).toEqual({
      locale: "en",
      fallback: true,
    });
  });

  describe("withPublicUrls", () => {
    it("should answer the poster as a url and drop the key", () => {
      const published = new Season(row, "en").withPublicUrls(toUrl);

      expect(published).not.toBeInstanceOf(Season);
      expect(published.posterUrl).toBe("https://cdn.test/posters/seasons/s-1/v1.webp");
      expect(published).not.toHaveProperty("posterKey");
    });

    it("should answer no url for a season without a poster", () => {
      expect(
        new Season({ ...row, posterKey: null }, "en").withPublicUrls(toUrl).posterUrl,
      ).toBeNull();
    });
  });
});
