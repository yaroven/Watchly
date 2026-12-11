import { BadRequestException } from "@nestjs/common";
import assertReferenced from "../assert-referenced.util";

describe("assertReferenced", () => {
  it("should pass when nothing is missing", () => {
    expect(() => assertReferenced([], "Genres")).not.toThrow();
  });

  it("should answer 400 naming every missing id", () => {
    expect(() => assertReferenced(["nope", "gone"], "Genres")).toThrow(BadRequestException);
    expect(() => assertReferenced(["nope", "gone"], "Genres")).toThrow(
      "Genres not found: nope, gone",
    );
  });
});
