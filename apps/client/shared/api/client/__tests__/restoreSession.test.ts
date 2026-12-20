import Role from "@/types/role";
import { api } from "@shared/api/client";
import restoreSession from "@shared/api/client/restoreSession";
import { authStore } from "@shared/lib/auth-store";
import MockAdapter from "axios-mock-adapter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(api);
  authStore.getState().clear();
  authStore.getState().setStatus("idle");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  mock.restore();
  vi.restoreAllMocks();
});

describe("restoreSession", () => {
  it("should sign the viewer in and resolve the status", async () => {
    mock.onPost("/auth/refresh").reply(200, { accessToken: "token", userId: "u1", role: Role.USER });

    const restoring = restoreSession();
    expect(authStore.getState().status).toBe("loading");
    await restoring;

    expect(authStore.getState()).toMatchObject({ status: "resolved", token: "token", userId: "u1" });
  });

  it.each([401, 500])("should resolve the status without a session when the refresh answers %s", async (code) => {
    mock.onPost("/auth/refresh").reply(code);

    await restoreSession();

    expect(authStore.getState()).toMatchObject({ status: "resolved", token: null });
  });

  it("should run only once", async () => {
    mock.onPost("/auth/refresh").reply(401);

    await Promise.all([restoreSession(), restoreSession()]);
    await restoreSession();

    expect(mock.history.post).toHaveLength(1);
  });
});
