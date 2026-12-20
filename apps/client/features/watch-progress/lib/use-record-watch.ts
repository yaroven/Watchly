"use client";

import { useViewer } from "@shared/lib/use-viewer";
import { useCallback, useRef } from "react";
import { isFinished, type WatchedEpisode } from "./watch-entries";
import { useWatchProgressStore } from "./watch-progress-store";

const SAVE_EVERY_SECONDS = 5;

export interface WatchSubject {
  titleId: string;
  episode?: WatchedEpisode;
  next?: WatchedEpisode;
}

export function useRecordWatch({ titleId, episode, next }: WatchSubject) {
  const { status, viewerKey } = useViewer();
  const record = useWatchProgressStore((state) => state.record);
  const lastSaved = useRef<{ position: number; finished: boolean } | null>(null);

  return useCallback(
    (position: number, duration: number) => {
      if (status === "pending" || !Number.isFinite(duration) || duration <= 0) return;

      const finished = isFinished(position, duration);
      const last = lastSaved.current;
      if (last && last.finished === finished && Math.abs(position - last.position) < SAVE_EVERY_SECONDS) return;

      lastSaved.current = { position, finished };
      record(viewerKey, { titleId, episode: episode ?? null, position, duration }, next ?? null);
    },
    [status, viewerKey, record, titleId, episode, next],
  );
}
