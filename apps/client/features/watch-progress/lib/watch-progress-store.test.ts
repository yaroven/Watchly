import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "watchly-watch-progress";
const entry = { titleId: "a", episode: null, position: 100, duration: 1000 };

let saved: Map<string, string>;

const loadStore = async () => (await import("./watch-progress-store")).useWatchProgressStore;

beforeEach(() => {
  vi.resetModules();
  saved = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("watch progress store", () => {
  it("should keep each viewer's progress apart and restore it", async () => {
    const store = await loadStore();
    store.getState().record("u1", entry, null);
    store.getState().record("u2", { ...entry, titleId: "b" }, null);

    vi.resetModules();
    const { entriesByViewer } = (await loadStore()).getState();

    expect(entriesByViewer).toEqual({ u1: [entry], u2: [{ ...entry, titleId: "b" }] });
  });

  it.each(["not json", JSON.stringify({ state: { entriesByViewer: { u1: [{ titleId: 4 }] } }, version: 1 })])(
    "should start empty from %s",
    async (raw) => {
      saved.set(KEY, raw);

      expect((await loadStore()).getState().entriesByViewer).toEqual({});
    },
  );

  it("should keep working when the browser refuses to store", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });
    const store = await loadStore();

    expect(() => store.getState().record("u1", entry, null)).not.toThrow();
    expect(store.getState().entriesByViewer.u1).toEqual([entry]);
  });
});
