import { describe, expect, it } from "vitest";
import { resumeLink } from "./resume-link";
import { MAX_ENTRIES, recordWatch, type WatchEntry } from "./watch-entries";

const HOUR = 3600;
const movie = (titleId: string, position: number): WatchEntry => ({ titleId, episode: null, position, duration: HOUR });
const first = { id: "e1", season: 1, number: 1 };
const second = { id: "e2", season: 1, number: 2 };
const episode = (watched: typeof first, position: number): WatchEntry => ({ titleId: "s", episode: watched, position, duration: HOUR });

describe("recordWatch", () => {
  it("should put the title watched last first, once", () => {
    const entries = [movie("a", 100), movie("b", 200)];

    expect(recordWatch(entries, movie("b", 300), null)).toEqual([movie("b", 300), movie("a", 100)]);
  });

  it("should ignore a title that was only opened", () => {
    expect(recordWatch([], movie("a", 10), null)).toEqual([]);
  });

  it("should remember a rewind to the start of a title already there", () => {
    expect(recordWatch([movie("a", 900)], movie("a", 0), null)).toEqual([movie("a", 0)]);
  });

  it("should keep the place in one episode when another was only opened", () => {
    const entries = [episode(first, 900)];

    expect(recordWatch(entries, episode(second, 5), null)).toBe(entries);
  });

  it("should drop a movie once only the credits are left", () => {
    expect(recordWatch([movie("a", 900), movie("b", 100)], movie("a", 3500), null)).toEqual([movie("b", 100)]);
  });

  it("should move on to the next episode once one is finished", () => {
    expect(recordWatch([episode(first, 900)], episode(first, 3500), second)).toEqual([
      { titleId: "s", episode: second, position: 0, duration: 0 },
    ]);
  });

  it("should forget the oldest title past the limit", () => {
    const entries = Array.from({ length: MAX_ENTRIES }, (_, index) => movie(`t${index}`, 100));
    const updated = recordWatch(entries, movie("new", 100), null);

    expect(updated).toHaveLength(MAX_ENTRIES);
    expect(updated[0].titleId).toBe("new");
    expect(updated.some((entry) => entry.titleId === `t${MAX_ENTRIES - 1}`)).toBe(false);
  });
});

describe("resumeLink", () => {
  it("should point at the second a movie stopped at", () => {
    expect(resumeLink(movie("a", 61.8))).toBe("/title/a/watch?t=61");
  });

  it("should name the episode, and no time when it has not been started", () => {
    expect(resumeLink(episode(second, 0))).toBe("/title/s/watch?episode=e2");
    expect(resumeLink(episode(second, 90))).toBe("/title/s/watch?episode=e2&t=90");
  });
});
