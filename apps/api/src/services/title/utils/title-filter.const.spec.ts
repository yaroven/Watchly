import { TITLE_FILTERABLE } from "./title-filter.const";

describe("TITLE_FILTERABLE", () => {
  it("lists the scalar columns and every registered relation", () => {
    expect(TITLE_FILTERABLE).toContain("network");
    expect(TITLE_FILTERABLE).toContain("genres");
  });

  it("has no duplicates", () => {
    expect(new Set(TITLE_FILTERABLE).size).toBe(TITLE_FILTERABLE.length);
  });
});
