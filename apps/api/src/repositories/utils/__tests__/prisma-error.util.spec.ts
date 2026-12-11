import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { isPrismaError, rejectDuplicate } from "../prisma-error.util";

describe("isPrismaError", () => {
  const known = (code: string) =>
    new Prisma.PrismaClientKnownRequestError("failed", { code, clientVersion: "7.8.0" });

  it("matches a known request error carrying that code", () => {
    expect(isPrismaError(known("P2002"), "P2002")).toBe(true);
  });

  it("does not match the same error under another code", () => {
    expect(isPrismaError(known("P2003"), "P2002")).toBe(false);
  });

  it("does not match an error that is not Prisma's", () => {
    expect(isPrismaError(Object.assign(new Error("x"), { code: "P2002" }), "P2002")).toBe(false);
  });
});

describe("rejectDuplicate", () => {
  const known = (code: string) =>
    new Prisma.PrismaClientKnownRequestError("failed", { code, clientVersion: "test" });

  it("should answer what the write answered", async () => {
    await expect(rejectDuplicate(() => Promise.resolve("row"), "taken")).resolves.toBe("row");
  });

  it("should turn a unique-constraint failure into a 400 with the message", async () => {
    const action = rejectDuplicate(
      () => Promise.reject(known("P2002")),
      "Genre with name Drama already exists",
    );

    await expect(action).rejects.toThrow(BadRequestException);
    await expect(action).rejects.toThrow("Genre with name Drama already exists");
  });

  it("should let any other failure through untouched", async () => {
    const other = known("P2003");

    await expect(rejectDuplicate(() => Promise.reject(other), "taken")).rejects.toBe(other);
  });
});
