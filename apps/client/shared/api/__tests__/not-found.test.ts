import { describe, expect, it, vi } from "vitest";
import { ApiError, InvalidResponseError, SessionUnusableError } from "../api-error";
import { notFoundIfMissing } from "../not-found";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
}));

const thrownBy = (error: unknown) => {
  try {
    return notFoundIfMissing(error);
  } catch (thrown) {
    return thrown;
  }
};

describe("notFoundIfMissing", () => {
  it.each([404, 400])("should answer not found when the api says %i", (status) => {
    expect(thrownBy(new ApiError("missing", status))).toBe(NOT_FOUND);
  });

  it.each([
    ["a server failure", new ApiError("down", 500)],
    ["a rate limit", new ApiError("slow down", 429)],
    ["an unreachable api", new ApiError("network")],
    ["a body of another shape", new InvalidResponseError([])],
    ["a lost session", new SessionUnusableError("gone")],
    ["a bug of ours", new TypeError("oops")],
  ])("should rethrow %s", (_what, error) => {
    expect(thrownBy(error)).toBe(error);
  });
});
