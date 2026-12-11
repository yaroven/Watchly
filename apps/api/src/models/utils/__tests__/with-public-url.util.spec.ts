import { withPublicUrl } from "@models/utils/with-public-url.util";

class Owner {
  constructor(
    readonly id: string,
    readonly posterKey: string | null,
  ) {}

  describe(): string {
    return this.id;
  }
}

describe("withPublicUrl", () => {
  const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

  it("should swap the key for its url and keep every other field", () => {
    expect(withPublicUrl(new Owner("o-1", "posters/o-1/v1.webp"), "poster", toUrl)).toEqual({
      id: "o-1",
      posterUrl: "https://cdn.test/posters/o-1/v1.webp",
    });
  });

  it("should answer no url for no key", () => {
    expect(withPublicUrl(new Owner("o-1", null), "poster", toUrl)).toEqual({
      id: "o-1",
      posterUrl: null,
    });
  });

  it("should answer a plain object that serialises without the model's methods", () => {
    const published = withPublicUrl(new Owner("o-1", null), "poster", toUrl);

    expect(published).not.toBeInstanceOf(Owner);
    expect(JSON.parse(JSON.stringify(published))).toEqual({ id: "o-1", posterUrl: null });
  });

  it("should leave the model it was given untouched", () => {
    const owner = new Owner("o-1", "posters/o-1/v1.webp");

    withPublicUrl(owner, "poster", toUrl);

    expect(owner.posterKey).toBe("posters/o-1/v1.webp");
  });
});
