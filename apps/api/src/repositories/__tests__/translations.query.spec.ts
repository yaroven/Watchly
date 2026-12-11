import { translationsInclude, translationsQuery } from "../queries/translations.query";

describe("translationsInclude", () => {
  it("should load nothing for English", () => {
    expect(translationsInclude("en")).toEqual({});
  });

  it("should load only the requested locale's row otherwise", () => {
    expect(translationsInclude("uk")).toEqual({ translations: { where: { locale: "uk" } } });
  });
});

describe("translationsQuery", () => {
  it("should add no include argument at all for English", () => {
    expect(translationsQuery("en")).toEqual({});
  });

  it("should include only the requested locale's row otherwise", () => {
    expect(translationsQuery("uk")).toEqual({
      include: { translations: { where: { locale: "uk" } } },
    });
  });
});
