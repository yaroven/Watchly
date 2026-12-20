import Role from "@/types/role";
import { api } from "@shared/api/client";
import endSession from "@shared/api/client/endSession";
import refreshOnce, { __resetRefreshForTests } from "@shared/api/client/refreshOnce";
import { authStore } from "@shared/lib/auth-store";
import { onSignOutElsewhere } from "@shared/lib/session-channel";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SESSION = { token: "token", userId: "u1", role: Role.USER };

let mock: MockAdapter;

beforeEach(() => {
  vi.stubGlobal("window", {});
  mock = new MockAdapter(axios);
  __resetRefreshForTests();
  authStore.getState().setSession(SESSION);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  mock.restore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("endSession", () => {
  it("should forget the viewer and tell the other tabs once the api dropped the cookie", async () => {
    mock.onPost("/auth/logout").reply(204);
    const otherTab = new BroadcastChannel("watchly-session");
    const heardElsewhere = vi.fn();
    otherTab.onmessage = heardElsewhere;
    const heardHere = vi.fn();
    const stop = onSignOutElsewhere(heardHere);

    await endSession();

    expect(authStore.getState()).toMatchObject({ token: null, userId: null });
    await vi.waitFor(() => expect(heardElsewhere).toHaveBeenCalledOnce());
    expect(heardHere).not.toHaveBeenCalled();
    stop();
    otherTab.close();
  });

  it("should keep the session when the api could not drop the cookie", async () => {
    mock.onPost("/auth/logout").reply(500);

    await expect(endSession()).rejects.toMatchObject({ statusCode: 500 });

    expect(authStore.getState().token).toBe("token");
  });

  it("should wait for a refresh in flight, whose answer would set the cookie again", async () => {
    const order: string[] = [];
    let answerRefresh = () => {};
    const refreshMock = new MockAdapter(api);
    refreshMock.onPost("/auth/refresh").reply(
      () =>
        new Promise((resolve) => {
          answerRefresh = () => {
            order.push("refresh");
            resolve([200, { accessToken: "new", userId: "u1", role: Role.USER }]);
          };
        }),
    );
    mock.onPost("/auth/logout").reply(() => {
      order.push("logout");
      return [204];
    });

    const refreshing = refreshOnce(api);
    const ending = endSession();
    await vi.waitFor(() => expect(refreshMock.history.post).toHaveLength(1));
    answerRefresh();
    await Promise.all([refreshing, ending]);

    expect(order).toEqual(["refresh", "logout"]);
    expect(authStore.getState().token).toBeNull();
    refreshMock.restore();
  });
});
