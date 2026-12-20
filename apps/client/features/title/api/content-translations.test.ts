import { episodeTranslations } from "@/features/episodes/api/episode.translations";
import { episodeRead } from "@/features/episodes/api/use-episode";
import { episodeListRead } from "@/features/episodes/api/use-episodes";
import { genreTranslations } from "@/features/genre/api/genre.translations";
import { genreListRead } from "@/features/genre/api/use-all-genres";
import { seasonTranslations } from "@/features/season/api/season.translations";
import { seasonRead } from "@/features/season/api/use-season";
import { seasonListRead } from "@/features/season/api/use-seasons";
import { watchlistRead } from "@/features/title-engagement/api/use-watchlist";
import type { TranslatableContent } from "@shared/api/content-translations";
import type { LocalizedRead } from "@shared/api/localized-query";
import type { ViewerKey } from "@shared/lib/use-viewer";
import { partialMatchKey } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { titleTranslations } from "./title.translations";
import { titleRead } from "./use-title";
import { titleListRead } from "./use-titles";

const VIEWER = "user-a" as string as ViewerKey;

const cases: [string, TranslatableContent<string>, string, LocalizedRead<unknown>[]][] = [
  ["title", titleTranslations, "t-1", [titleRead("t-1"), titleListRead(), watchlistRead()]],
  ["season", seasonTranslations, "s-1", [seasonRead("s-1"), seasonListRead("t-1")]],
  ["episode", episodeTranslations, "e-1", [episodeRead("e-1"), episodeListRead("s-1")]],
  ["genre", genreTranslations, "g-1", [genreListRead(), titleRead("t-1"), watchlistRead()]],
];

describe.each(cases)("a %s translation write", (_kind, content, id, reads) => {
  const copies = content.copies(id);
  const refreshes = (key: readonly unknown[]) => copies.some((prefix) => partialMatchKey(key, prefix));

  it("should refresh the stored translations", () => {
    expect(refreshes(content.translationsKey(id))).toBe(true);
  });

  it.each(["en", "uk"] as const)("should refresh every read that shows the translated text in %s", (locale) => {
    for (const read of reads) expect(refreshes(read.key({ locale, viewerKey: VIEWER }))).toBe(true);
  });

  it("should label every field it edits", () => {
    expect(content.fields.length).toBeGreaterThan(0);
    for (const field of content.fields) expect(field.maxLength).toBeGreaterThan(0);
  });
});
