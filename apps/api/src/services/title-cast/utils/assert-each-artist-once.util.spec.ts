import { BadRequestException } from "@nestjs/common";
import assertEachArtistOnce from "./assert-each-artist-once.util";

describe("assertEachArtistOnce", () => {
  it("should pass a cast where every artist appears once", () => {
    expect(() => assertEachArtistOnce([{ artistId: "a-1" }, { artistId: "a-2" }])).not.toThrow();
  });

  it("should pass an empty cast", () => {
    expect(() => assertEachArtistOnce([])).not.toThrow();
  });

  it("should compare artists by id, not by credit, so two credits for one artist are caught", () => {
    expect(() =>
      assertEachArtistOnce([
        { artistId: "a-1", character: "Neo" },
        { artistId: "a-1", character: "Thomas Anderson" },
      ]),
    ).toThrow(BadRequestException);
  });

  it("should name each repeated artist once, however often it repeats", () => {
    expect(() =>
      assertEachArtistOnce([
        { artistId: "a-1" },
        { artistId: "a-2" },
        { artistId: "a-1" },
        { artistId: "a-1" },
        { artistId: "a-2" },
        { artistId: "a-3" },
      ]),
    ).toThrow("Each artist can be credited once per title: a-1, a-2");
  });
});
