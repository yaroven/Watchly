"use client";

import { titleRead } from "@features/title/api/use-title";
import Catalog from "@features/title/components/Catalog";
import { resumeLink, useWatchEntries, useWatchProgressStore, type WatchEntry } from "@features/watch-progress";
import { toApiError } from "@shared/api/api-error";
import { localizedQuery } from "@shared/api/localized-query";
import { useContentLocale } from "@shared/lib/content-locale-scope";
import { useViewer } from "@shared/lib/use-viewer";
import { useQueries } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

export default function ContinueWatchingRow() {
  const t = useTranslations("title");
  const { viewerKey } = useViewer();
  const locale = useContentLocale();
  const entries = useWatchEntries();
  const forget = useWatchProgressStore((state) => state.forget);

  const titles = useQueries({ queries: entries.map((entry) => localizedQuery(titleRead(entry.titleId), { locale, viewerKey })) });

  const goneIds = entries
    .filter((_, index) => titles[index].error && toApiError(titles[index].error).statusCode === 404)
    .map((entry) => entry.titleId)
    .join();

  useEffect(() => {
    if (goneIds) goneIds.split(",").forEach((id) => forget(viewerKey, id));
  }, [goneIds, forget, viewerKey]);

  const noteOf = ({ episode, position, duration }: WatchEntry) =>
    episode
      ? t("episodes.shortCode", { season: episode.season, episode: episode.number })
      : t("card.minutesLeft", { minutes: Math.max(1, Math.round((duration - position) / 60)) });

  const items = entries.flatMap((entry, index) => {
    const title = titles[index].data;
    if (!title) return [];
    const progress = entry.duration ? (entry.position / entry.duration) * 100 : 0;
    return [{ ...title, playback: { href: resumeLink(entry), note: noteOf(entry), progress } }];
  });
  const isLoading = !items.length && titles.some((title) => title.isPending);

  if (!items.length && !isLoading) return null;

  return <Catalog title={t("discover.continueWatching")} bleed items={items} isLoading={isLoading} skeletonCount={entries.length} />;
}
