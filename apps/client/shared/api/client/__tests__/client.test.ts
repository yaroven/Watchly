import Role from "@/types/role";
import { SessionUnusableError } from "@shared/api/api-error";
import { api } from "@shared/api/client";
import createApiWrapper from "@shared/api/client/createApiWrapper";
import { createBaseAxiosClient } from "@shared/api/client/createBaseClient";
import { __resetRefreshForTests } from "@shared/api/client/refreshOnce";
import { authStore } from "@shared/lib/auth-store";
import { APP } from "@shared/lib/routes";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function tokenWith(payload: Record<string, unknown>): string {
  return `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;
}

const EXPIRED = tokenWith({ userId: "u1", role: Role.USER, exp: Math.floor(Date.now() / 1000) - 60 });
const FRESH = tokenWith({ userId: "u1", role: Role.USER, exp: Math.floor(Date.now() / 1000) + 3600 });

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(api);
  __resetRefreshForTests();
  vi.stubGlobal("window", { location: { href: "" } });
  authStore.getState().clear();
  authStore.getState().setStatus("resolved");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  mock.restore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function signIn(token: string) {
  authStore.getState().setSession({ token, userId: "u1", role: Role.USER });
}

describe("identity from the refresh response", () => {
  function refreshAfter401(body: unknown) {
    signIn(FRESH);
    mock.onGet("/title").replyOnce(401).onGet("/title").reply(200, []);
    mock.onPost("/auth/refresh").reply(200, body);
    return api.get("/title").catch(() => undefined);
  }

  it("should prefer the body over parsing the token", async () => {
    await refreshAfter401({ accessToken: FRESH, userId: "u2", role: Role.ADMIN });

    expect(authStore.getState().userId).toBe("u2");
    expect(authStore.getState().role).toBe(Role.ADMIN);
  });

  it("should fall back to the token's role when the body carries one it does not know", async () => {
    await refreshAfter401({ accessToken: FRESH, userId: "u1", role: "superuser" });

    expect(authStore.getState().userId).toBe("u1");
    expect(authStore.getState().role).toBe(Role.USER);
  });

  it("should refuse rather than swap the viewer when body and token disagree about who", async () => {
    await refreshAfter401({ accessToken: FRESH, userId: "u2", role: "superuser" });

    expect(authStore.getState().userId).not.toBe("u1");
    expect(authStore.getState().token).toBeNull();
  });

  it("should end the session when the response carries no usable identity", async () => {
    await refreshAfter401({ accessToken: "opaque-token" });

    expect(authStore.getState().token).toBeNull();
  });

  it("should not put the internal reason in front of the viewer", async () => {
    const detail = new SessionUnusableError("/auth/refresh returned no identity this client can use");

    expect(detail.message).toBe("Your session could not be restored. Please sign in again.");
    expect(detail.details).toContain("no identity this client can use");
  });
});

describe("server-side", () => {
  it("should never attach a token or refresh when there is no window", async () => {
    signIn(EXPIRED);
    vi.unstubAllGlobals();
    mock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });
    mock.onGet("/title").reply(200, []);

    await api.get("/title");

    expect(mock.history.post).toHaveLength(0);
    expect(mock.history.get[0].headers?.Authorization).toBeUndefined();
  });
});

describe("the reactive 401 path", () => {
  it("should refresh once and retry the original request", async () => {
    signIn(FRESH);
    mock
      .onGet("/title")
      .replyOnce(401)
      .onGet("/title")
      .reply(200, [{ id: "t1" }]);
    mock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });

    const response = await api.get("/title");

    expect(response.status).toBe(200);
    expect(mock.history.post).toHaveLength(1);
    expect(authStore.getState().token).toBe(FRESH);
  });

  it("should say so before tearing the session down", async () => {
    signIn(FRESH);
    mock.onGet("/title").reply(401);
    mock.onPost("/auth/refresh").reply(401);

    await expect(api.get("/title")).rejects.toThrow();

    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("Session ended"));
  });

  it("should end the session and send the viewer to login when the refresh is refused", async () => {
    signIn(FRESH);
    mock.onGet("/title").reply(401);
    mock.onPost("/auth/refresh").reply(401);

    await expect(api.get("/title")).rejects.toThrow();

    expect(authStore.getState().token).toBeNull();
    expect(window.location.href).toBe(`/en${APP.LOGIN}`);
  });

  it("should keep the session when the refresh fails for a transient reason", async () => {
    signIn(FRESH);
    mock.onGet("/title").reply(401);
    mock.onPost("/auth/refresh").reply(500);

    await expect(api.get("/title")).rejects.toThrow();

    expect(authStore.getState().token).toBe(FRESH);
    expect(window.location.href).toBe("");
  });

  it("should not retry the same request twice", async () => {
    signIn(FRESH);
    mock.onGet("/title").reply(401);
    mock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });

    await expect(api.get("/title")).rejects.toThrow();

    expect(mock.history.get).toHaveLength(2);
  });

  it("should coalesce concurrent refreshes into one call", async () => {
    signIn(FRESH);
    mock.onGet("/title").replyOnce(401).onGet("/title").reply(200, []);
    mock.onGet("/genre").replyOnce(401).onGet("/genre").reply(200, []);
    mock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });

    await Promise.all([api.get("/title"), api.get("/genre")]);

    expect(mock.history.post).toHaveLength(1);
  });
});

describe("Accept-Language", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { documentElement: { lang: "uk" } });
    mock.onGet("/titles").reply(200, {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should send the page's language when the request names none", async () => {
    await api.get("/titles");

    expect(mock.history.get[0].headers?.["Accept-Language"]).toBe("uk");
  });

  it("should keep a language the caller asked for, even on a page in another one", async () => {
    await api.get("/titles", { headers: { "Accept-Language": "en" } });

    expect(mock.history.get[0].headers?.["Accept-Language"]).toBe("en");
  });
});

describe("operation modes", () => {
  let globalMock: MockAdapter;

  beforeEach(() => {
    globalMock = new MockAdapter(axios);
  });

  afterEach(() => {
    globalMock.restore();
  });

  const build = () => {
    const { createOperation } = createApiWrapper((config) => createBaseAxiosClient(undefined, config));
    return createOperation(async (client, id: string) => (await client.get(`/titles/${id}`)).data);
  };

  it("should send an unauthenticated operation without the viewer's token", async () => {
    signIn(FRESH);
    globalMock.onGet("/titles/t1").reply(200, {});

    await build().unauthenticated("t1");

    expect(globalMock.history.get[0].headers?.Authorization).toBeFalsy();
  });

  it("should not retry an unauthenticated operation as the viewer on a 401", async () => {
    signIn(FRESH);
    globalMock.onGet("/titles/t1").reply(401);
    globalMock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });

    await expect(build().unauthenticated("t1")).rejects.toThrow();

    expect(globalMock.history.post).toHaveLength(0);
    expect(globalMock.history.get).toHaveLength(1);
  });

  it("should send a jwt operation with the token it was given, not the viewer's", async () => {
    signIn(FRESH);
    globalMock.onGet("/titles/t1").reply(200, {});

    await build().jwt("other-token", "t1");

    expect(globalMock.history.get[0].headers?.Authorization).toBe("Bearer other-token");
  });

  it("should not refresh the viewer's session when a jwt operation gets a 401", async () => {
    signIn(FRESH);
    globalMock.onGet("/titles/t1").reply(401);
    globalMock.onPost("/auth/refresh").reply(200, { accessToken: FRESH, userId: "u1", role: Role.USER });

    await expect(build().jwt("other-token", "t1")).rejects.toThrow();

    expect(globalMock.history.post).toHaveLength(0);
  });

  it("should map errors from every mode to ApiError", async () => {
    globalMock.onGet("/titles/t1").reply(404, { message: "Title not found" });

    await expect(build().unauthenticated("t1")).rejects.toMatchObject({ name: "ApiError", statusCode: 404 });
  });
});
