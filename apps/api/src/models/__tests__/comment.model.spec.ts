import { Role } from "@prisma/client";
import { CommentWithAuthor } from "../../services/comment/comment.types";
import { Actor } from "../actor.model";
import { Comment } from "../comment.model";

describe("Comment", () => {
  const row = (displayName: string | null) =>
    ({
      id: "c-1",
      text: "hi",
      hasSpoiler: false,
      createdAt: new Date(0),
      user: { id: "u-1", email: "trinity@example.com", displayName, avatarKey: null },
      counters: null,
    }) as unknown as CommentWithAuthor;

  it("should name the author by their display name", () => {
    expect(new Comment(row("Trinity")).author.name).toBe("Trinity");
  });

  it("should fall back to the part of the email before the @", () => {
    expect(new Comment(row(null)).author.name).toBe("trinity");
  });

  it("should count nothing and hold no vote when the row carries neither", () => {
    expect(new Comment(row(null))).toMatchObject({
      likes: 0,
      dislikes: 0,
      replyCount: 0,
      myReaction: null,
      replies: [],
    });
  });

  describe("withPublicUrls", () => {
    const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);
    const withAvatar = (id: string, avatarKey: string | null) =>
      ({
        ...row(null),
        id,
        user: { ...row(null).user, avatarKey },
      }) as unknown as CommentWithAuthor;

    it("should publish the author's avatar on the comment and on every reply", () => {
      const reply = new Comment(withAvatar("r-1", "avatars/r/v1.webp"));
      const published = new Comment(withAvatar("c-1", null), [reply]).withPublicUrls(toUrl);

      expect(published.author.avatarUrl).toBeNull();
      expect(published.replies[0].author.avatarUrl).toBe("https://cdn.test/avatars/r/v1.webp");
      expect(published.replies[0].author).not.toHaveProperty("avatarKey");
    });
  });

  describe("its place in a thread", () => {
    const stored = (titleId: string | null, parentId: string | null) =>
      new Comment({ ...row(null), titleId, parentId } as unknown as CommentWithAuthor);

    it("should hang a root off its title and accept replies", () => {
      const root = stored("t-1", null);

      expect(root.subject()).toEqual({ titleId: "t-1" });
      expect(root.acceptsReplies()).toBe(true);
    });

    it("should hang a reply off its parent and refuse replies, since threads are one level deep", () => {
      const reply = stored(null, "c-0");

      expect(reply.subject()).toEqual({ parentId: "c-0" });
      expect(reply.acceptsReplies()).toBe(false);
    });

    it("should be in its own title's thread and no other", () => {
      expect(stored("t-1", null).isInThread("t-1")).toBe(true);
      expect(stored("t-1", null).isInThread("t-2")).toBe(false);
    });

    it("should be in no title's thread as a reply", () => {
      expect(stored(null, "c-0").isInThread("t-1")).toBe(false);
    });

    it("should keep its place out of the response", () => {
      const published = stored("t-1", null).withPublicUrls(() => null);

      expect(JSON.parse(JSON.stringify(published))).not.toHaveProperty("titleId");
      expect(JSON.parse(JSON.stringify(published))).not.toHaveProperty("parentId");
      expect(Object.keys(published)).not.toContain("subject");
    });
  });

  describe("canBeDeletedBy", () => {
    const comment = new Comment(row(null));

    it("should let the author delete their own comment", () => {
      expect(comment.canBeDeletedBy(new Actor("u-1", Role.USER))).toBe(true);
    });

    it("should refuse another user", () => {
      expect(comment.canBeDeletedBy(new Actor("u-2", Role.USER))).toBe(false);
    });

    it("should let an admin delete anyone's", () => {
      expect(comment.canBeDeletedBy(new Actor("admin-1", Role.ADMIN))).toBe(true);
    });
  });
});
