import { Prisma } from "@prisma/client";
import { isPrismaError } from "./prisma-error.util";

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
