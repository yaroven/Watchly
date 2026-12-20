"use client";

import { useViewer } from "@shared/lib/use-viewer";
import type { WatchEntry } from "./watch-entries";
import { useWatchProgressStore } from "./watch-progress-store";

const NO_ENTRIES: WatchEntry[] = [];

export function useWatchEntries(): WatchEntry[] {
  const { status, viewerKey } = useViewer();
  return useWatchProgressStore((state) => (status === "pending" ? NO_ENTRIES : (state.entriesByViewer[viewerKey] ?? NO_ENTRIES)));
}
