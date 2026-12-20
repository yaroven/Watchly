import { describe, expect, it } from "vitest";
import { formatCount } from "../format-count";

const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatCount", () => {
  it.each([
    [999, "999"],
    [1000, "1K"],
    [1500, "1.5K"],
    [2_300_000, "2.3M"],
  ])("should shorten %i in English", (count, expected) => {
    expect(formatCount(count, "en")).toBe(expected);
  });

  it.each([
    [999, "999"],
    [1500, "1,5 тис."],
    [2_300_000, "2,3 млн"],
  ])("should shorten %i in Ukrainian", (count, expected) => {
    expect(plain(formatCount(count, "uk"))).toBe(expected);
  });
});
