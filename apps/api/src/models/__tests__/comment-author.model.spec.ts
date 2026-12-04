import { CommentAuthorRow } from "../../services/comment/comment.types";
import { CommentAuthor } from "../comment-author.model";

describe("CommentAuthor", () => {
  const row: CommentAuthorRow = {
    id: "u-1",
    email: "trinity@example.com",
    displayName: "Trinity",
    avatarKey: "avatars/u-1/v1.webp",
    ratings: [{ score: 9 }],
  };
  const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

  it("should show the author by name, never by email", () => {
    const author = new CommentAuthor(row);

    expect(author.name).toBe("Trinity");
    expect(author).not.toHaveProperty("email");
  });

  it("should fall back to the part of the email before the @", () => {
    expect(new CommentAuthor({ ...row, displayName: null }).name).toBe("trinity");
  });

  it("should carry the author's own score for the title, or none", () => {
    expect(new CommentAuthor(row).score).toBe(9);
    expect(new CommentAuthor({ ...row, ratings: [] }).score).toBeNull();
  });

  describe("withPublicUrls", () => {
    it("should answer the avatar as a url and drop the key", () => {
      const published = new CommentAuthor(row).withPublicUrls(toUrl);

      expect(published).not.toBeInstanceOf(CommentAuthor);
      expect(published).toEqual({
        id: "u-1",
        name: "Trinity",
        avatarUrl: "https://cdn.test/avatars/u-1/v1.webp",
        score: 9,
      });
      expect(published).not.toHaveProperty("avatarKey");
    });

    it("should answer no url for an author without an avatar", () => {
      expect(
        new CommentAuthor({ ...row, avatarKey: null }).withPublicUrls(toUrl).avatarUrl,
      ).toBeNull();
    });
  });
});
