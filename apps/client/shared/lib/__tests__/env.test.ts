import { afterEach, describe, expect, it, vi } from "vitest";
import { requireInProduction } from "../env";

afterEach(() => vi.unstubAllEnvs());

describe("requireInProduction", () => {
  it("should use the value that is set", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(requireInProduction("https://watchly.example", "SOME_URL", "http://localhost")).toBe("https://watchly.example");
  });

  it("should fall back outside production", () => {
    expect(requireInProduction(undefined, "SOME_URL", "http://localhost")).toBe("http://localhost");
  });

  it.each([undefined, ""])("should name the missing variable in production when it is %o", (value) => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() => requireInProduction(value, "SOME_URL", "http://localhost")).toThrow("SOME_URL");
  });
});
