import { User as PrismaUser, Role } from "@prisma/client";
import { User } from "../user.model";

describe("User", () => {
  const row: PrismaUser = {
    id: "u-1",
    email: "neo@example.com",
    password: "$argon2id$hash",
    role: Role.USER,
    createdAt: new Date(0),
    displayName: "Neo",
    avatarKey: null,
  } as PrismaUser;

  it("should never carry the password, even when handed the whole row", () => {
    expect(new User(row)).not.toHaveProperty("password");
  });

  it("should carry the fields a response may show", () => {
    expect(new User(row)).toMatchObject({
      id: "u-1",
      email: "neo@example.com",
      role: Role.USER,
      displayName: "Neo",
      avatarKey: null,
    });
  });

  describe("withPublicUrls", () => {
    const toUrl = (key: string | null | undefined) => (key ? `https://cdn.test/${key}` : null);

    it("should answer the avatar as a url and drop the key", () => {
      const published = new User({ ...row, avatarKey: "avatars/u-1/v1.webp" }).withPublicUrls(
        toUrl,
      );

      expect(published).toEqual({
        id: "u-1",
        email: "neo@example.com",
        role: Role.USER,
        createdAt: new Date(0),
        displayName: "Neo",
        avatarUrl: "https://cdn.test/avatars/u-1/v1.webp",
      });
    });

    it("should answer no url for a user without an avatar", () => {
      expect(new User(row).withPublicUrls(toUrl).avatarUrl).toBeNull();
    });
  });
});
