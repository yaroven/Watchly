import { episodeKeys } from "@/features/episodes/api/episode.keys";
import EpisodeService from "@/features/episodes/api/episode.service";
import { episodeRead } from "@/features/episodes/api/use-episode";
import { episodeListRead } from "@/features/episodes/api/use-episodes";
import genreKeys from "@/features/genre/api/genre.keys";
import genreService from "@/features/genre/api/genre.service";
import { genreListRead } from "@/features/genre/api/use-all-genres";
import seasonKeys from "@/features/season/api/season.keys";
import SeasonService from "@/features/season/api/season.service";
import { seasonRead } from "@/features/season/api/use-season";
import { seasonListRead } from "@/features/season/api/use-seasons";
import titleEngagementService from "@/features/title-engagement/api/title-engagement.service";
import { watchlistRead } from "@/features/title-engagement/api/use-watchlist";
import { localizedQuery, type LocalizedRead } from "@shared/api/localized-query";
import type { ContentLocale } from "@shared/lib/content-locale";
import type { ViewerKey } from "@shared/lib/use-viewer";
import { partialMatchKey, type QueryKey } from "@tanstack/react-query";
import { afterEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { catalogueCopies } from "./catalogue-copies";
import titleService from "./title.service";
import { titleRead } from "./use-title";
import { titleCastRead } from "./use-title-cast";
import { titleListRead } from "./use-titles";

const VIEWER = "user-a" as string as ViewerKey;
const LOCALES: ContentLocale[] = ["en", "uk"];

type ServiceSpy = MockInstance<(...args: never[]) => Promise<unknown>>;
type Case = [name: string, read: LocalizedRead<unknown>, spy: () => ServiceSpy, writePrefixes: QueryKey[]];

const cases: Case[] = [
  ["title detail", titleRead("t-1"), () => vi.spyOn(titleService, "getById"), catalogueCopies.title("t-1")],
  ["title list", titleListRead({ limit: 5 }), () => vi.spyOn(titleService, "getAll"), catalogueCopies.anyTitle()],
  ["title cast", titleCastRead("t-1"), () => vi.spyOn(titleService, "getCast"), catalogueCopies.titleCast("t-1")],
  ["season detail", seasonRead("s-1"), () => vi.spyOn(SeasonService, "getById"), [seasonKeys.detailPrefix("s-1")]],
  ["season list", seasonListRead("t-1"), () => vi.spyOn(SeasonService, "getAll"), [seasonKeys.all()]],
  ["episode detail", episodeRead("e-1"), () => vi.spyOn(EpisodeService, "getById"), [episodeKeys.detailPrefix("e-1")]],
  ["episode list", episodeListRead("s-1"), () => vi.spyOn(EpisodeService, "getAll"), [episodeKeys.all()]],
  ["genre list", genreListRead({ limit: 100 }), () => vi.spyOn(genreService, "getAll"), catalogueCopies.anyGenre()],
  ["watchlist", watchlistRead({ page: 1 }), () => vi.spyOn(titleEngagementService, "getWatchlist"), catalogueCopies.titleEngagement("t-1")],
];

afterEach(() => vi.restoreAllMocks());

describe.each(cases)("the %s read", (_name, read, spy, writePrefixes) => {
  it.each(LOCALES)("should key and fetch in the same language (%s)", async (locale) => {
    const fetch = spy().mockResolvedValue(undefined as never);
    const query = localizedQuery(read, { locale, viewerKey: VIEWER });

    await query.queryFn();

    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]).toContain(locale);
    expect(query.queryKey).toContainEqual(expect.objectContaining({ locale }));
  });

  it("should keep the two languages in separate cache entries", () => {
    const en = read.key({ locale: "en", viewerKey: VIEWER });
    const uk = read.key({ locale: "uk", viewerKey: VIEWER });
    expect(en).not.toEqual(uk);
    expect(partialMatchKey(en, uk)).toBe(false);
  });

  it.each(LOCALES)("should be refreshed by its writes in %s", (locale) => {
    const key = read.key({ locale, viewerKey: VIEWER });
    expect(writePrefixes.some((prefix) => partialMatchKey(key, prefix))).toBe(true);
  });
});

describe("viewer-dependent reads", () => {
  it.each([
    ["title detail", titleRead("t-1")],
    ["title list", titleListRead()],
    ["watchlist", watchlistRead()],
  ])("should keep each viewer's %s apart", (_name, read) => {
    const a = read.key({ locale: "en", viewerKey: VIEWER });
    const b = read.key({ locale: "en", viewerKey: "user-b" as string as ViewerKey });
    expect(a).not.toEqual(b);
  });
});

describe("the genre list", () => {
  it("should not be confused with a translation read", () => {
    expect(partialMatchKey(genreListRead().key({ locale: "uk", viewerKey: VIEWER }), genreKeys.translations("g-1"))).toBe(false);
  });
});
