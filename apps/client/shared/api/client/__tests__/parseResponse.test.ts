import { describeApiError, InvalidResponseError } from "@shared/api/api-error";
import type { AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiDateSchema } from "../../response-schemas";
import parseResponse from "../parseResponse";

const schema = z.object({ id: z.string(), createdAt: apiDateSchema });
const respond = (data: unknown) => ({ data, config: { method: "get", url: "/things" } }) as AxiosResponse<unknown>;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => vi.restoreAllMocks());

describe("parseResponse", () => {
  it("should turn api dates into Date and drop fields the schema does not name", () => {
    expect(parseResponse(schema, respond({ id: "1", createdAt: "2026-01-02T03:04:05.000Z", extra: true }))).toEqual({
      id: "1",
      createdAt: new Date("2026-01-02T03:04:05.000Z"),
    });
  });

  it("should reject a body of another shape and log where it differs, without its values", () => {
    expect(() => parseResponse(schema, respond({ id: 4815162342, createdAt: "soon" }))).toThrow(InvalidResponseError);

    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("/things");
    expect(logged).toContain("createdAt");
    expect(logged).not.toContain("4815162342");
  });

  it("should not be described to the viewer as a network failure", () => {
    expect(describeApiError(new InvalidResponseError([]), (key) => key)).toBe("unexpected");
  });
});
