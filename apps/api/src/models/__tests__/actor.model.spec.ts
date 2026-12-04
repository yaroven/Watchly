import { Role } from "@prisma/client";
import { Actor } from "../actor.model";

describe("Actor", () => {
  const author = new Actor("user-1", Role.USER);
  const admin = new Actor("admin-1", Role.ADMIN);

  it("knows an admin from a user", () => {
    expect(admin.isAdmin()).toBe(true);
    expect(author.isAdmin()).toBe(false);
  });
});
