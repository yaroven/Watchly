import titleQuery from "../queries/title.query";

describe("titleQuery", () => {
  it("should include no translations anywhere for English", () => {
    expect(titleQuery.base("en")).toEqual({ genres: true, externalRatings: true });
  });

  it("should load only the requested locale's row for the title and each genre", () => {
    expect(titleQuery.base("uk")).toEqual({
      genres: { include: { translations: { where: { locale: "uk" } } } },
      externalRatings: true,
      translations: { where: { locale: "uk" } },
    });
  });

  it("should carry the locale into the engagement read shape", () => {
    expect(titleQuery.withEngagement(null, "uk")).toMatchObject({
      translations: { where: { locale: "uk" } },
      engagement: true,
      counters: true,
    });
  });

  describe("attachGenres", () => {
    it("connects every genre by id", () => {
      expect(titleQuery.attachGenres(["drama", "comedy"])).toEqual({
        connect: [{ id: "drama" }, { id: "comedy" }],
      });
    });

    it("leaves the relation out when there is nothing to attach", () => {
      expect(titleQuery.attachGenres(undefined)).toBeUndefined();
      expect(titleQuery.attachGenres([])).toBeUndefined();
    });
  });

  describe("replaceGenres", () => {
    it("replaces the whole set rather than adding to it", () => {
      expect(titleQuery.replaceGenres(["drama"])).toEqual({ set: [{ id: "drama" }] });
    });

    it("clears every genre for an empty list, so an admin can remove the last one", () => {
      expect(titleQuery.replaceGenres([])).toEqual({ set: [] });
    });

    it("leaves the genres untouched when the field was not sent", () => {
      expect(titleQuery.replaceGenres(undefined)).toBeUndefined();
    });
  });
});
