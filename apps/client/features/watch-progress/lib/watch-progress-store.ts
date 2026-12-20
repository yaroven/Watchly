import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { recordWatch, type WatchedEpisode, type WatchEntry, watchEntrySchema } from "./watch-entries";

const STORAGE_KEY = "watchly-watch-progress";

interface WatchProgressState {
  entriesByViewer: Record<string, WatchEntry[]>;
  record: (viewerKey: string, watched: WatchEntry, next: WatchedEpisode | null) => void;
  forget: (viewerKey: string, titleId: string) => void;
}

const persistedSchema = z.object({ entriesByViewer: z.record(z.string(), z.array(watchEntrySchema)) });

const browserStorage: StateStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      return;
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      return;
    }
  },
};

export const useWatchProgressStore = create<WatchProgressState>()(
  persist(
    (set) => ({
      entriesByViewer: {},
      record: (viewerKey, watched, next) =>
        set(({ entriesByViewer }) => ({
          entriesByViewer: { ...entriesByViewer, [viewerKey]: recordWatch(entriesByViewer[viewerKey] ?? [], watched, next) },
        })),
      forget: (viewerKey, titleId) =>
        set(({ entriesByViewer }) => ({
          entriesByViewer: {
            ...entriesByViewer,
            [viewerKey]: (entriesByViewer[viewerKey] ?? []).filter((entry) => entry.titleId !== titleId),
          },
        })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => browserStorage),
      partialize: ({ entriesByViewer }) => ({ entriesByViewer }),
      merge: (persisted, current) => ({ ...current, ...persistedSchema.safeParse(persisted).data }),
    },
  ),
);

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("storage", ({ key }) => {
    if (key === STORAGE_KEY) void useWatchProgressStore.persist.rehydrate();
  });
}
