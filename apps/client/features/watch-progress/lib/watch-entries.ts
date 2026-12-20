import { z } from "zod";

export const MAX_ENTRIES = 12;
const MIN_WATCHED_SECONDS = 30;
const MIN_WATCHED_SHARE = 0.05;
const FINISHED_SHARE = 0.95;

const watchedEpisodeSchema = z.object({ id: z.string(), season: z.number(), number: z.number() });

export const watchEntrySchema = z.object({
  titleId: z.string(),
  episode: watchedEpisodeSchema.nullable(),
  position: z.number().min(0),
  duration: z.number().min(0),
});

export type WatchedEpisode = z.infer<typeof watchedEpisodeSchema>;
export type WatchEntry = z.infer<typeof watchEntrySchema>;

export const isFinished = (position: number, duration: number) => position >= duration * FINISHED_SHARE;

const isStarted = (position: number, duration: number) => position >= Math.min(MIN_WATCHED_SECONDS, duration * MIN_WATCHED_SHARE);

export function recordWatch(entries: WatchEntry[], watched: WatchEntry, next: WatchedEpisode | null): WatchEntry[] {
  const { titleId, episode, position, duration } = watched;
  const others = entries.filter((entry) => entry.titleId !== titleId);

  if (isFinished(position, duration)) {
    return next ? [{ titleId, episode: next, position: 0, duration: 0 }, ...others].slice(0, MAX_ENTRIES) : others;
  }

  const isKnown = entries.some((entry) => entry.titleId === titleId && entry.episode?.id === episode?.id);
  if (!isKnown && !isStarted(position, duration)) return entries;

  return [watched, ...others].slice(0, MAX_ENTRIES);
}
