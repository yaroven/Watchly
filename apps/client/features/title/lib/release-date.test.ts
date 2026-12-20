import { describe, expect, it } from "vitest";
import { releaseYear } from "./release-date";

describe("releaseYear", () => {
  it("should keep the calendar year of a title released on the first of January", () => {
    expect(releaseYear({ releaseDate: "2024-01-01T00:00:00.000Z" })).toBe("2024");
  });
});
