import { withPublicUrl } from "./public-url.util";

describe("withPublicUrl", () => {
  const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

  it("replaces the stored key with the url it resolves to", () => {
    expect(
      withPublicUrl(
        { id: "t-1", posterKey: "posters/t-1/v1.webp" },
        "posterKey",
        "posterUrl",
        toUrl,
      ),
    ).toEqual({
      id: "t-1",
      posterUrl: "https://cdn.test/posters/t-1/v1.webp",
    });
  });

  it("answers a null url for a missing key", () => {
    expect(withPublicUrl({ id: "t-1", posterKey: null }, "posterKey", "posterUrl", toUrl)).toEqual({
      id: "t-1",
      posterUrl: null,
    });
  });

  it("never sends the storage key on", () => {
    const result = withPublicUrl(
      { id: "u-1", avatarKey: "avatars/u-1/v1.webp" },
      "avatarKey",
      "avatarUrl",
      toUrl,
    );

    expect(result).not.toHaveProperty("avatarKey");
  });
});
