"use client";

import { type Episode, useEpisodeStreamUrl } from "@features/episodes";
import { isPlayable } from "@features/transcoding";
import { useQueryState } from "nuqs";
import { useCallback, useMemo, useState } from "react";
import { nextEpisode, startEpisode } from "./episode-session";

interface SeriesPlaybackInput {
  episodes: Episode[];
  initialEpisodeId: string;
  initialEpisodeUrl?: string;
}

export function useSeriesPlayback({ episodes, initialEpisodeId, initialEpisodeUrl }: SeriesPlaybackInput) {
  const [episodeParam, setEpisodeParam] = useQueryState("episode", { history: "replace", shallow: true, scroll: false });
  const [startAt, setStartAt] = useState<number>();
  const [autoPlay, setAutoPlay] = useState(false);

  const episode = useMemo(() => startEpisode(episodes, episodeParam ?? initialEpisodeId), [episodeParam, episodes, initialEpisodeId]);
  const episodeId = episode?.id ?? "";
  const usesServerUrl = episodeId === initialEpisodeId && !!initialEpisodeUrl;
  const canPlay = !!episode && isPlayable(episode);

  const { data: fetchedUrl, isPending } = useEpisodeStreamUrl(episodeId, { enabled: canPlay && !usesServerUrl });
  const streamUrl = !canPlay ? undefined : usesServerUrl ? initialEpisodeUrl : fetchedUrl || undefined;

  const select = useCallback(
    (id: string) => {
      setStartAt(0);
      setAutoPlay(true);
      void setEpisodeParam(id);
    },
    [setEpisodeParam],
  );

  const next = useMemo(() => nextEpisode(episodes, episodeId), [episodes, episodeId]);

  const playNext = useCallback(() => {
    if (next) select(next.id);
  }, [next, select]);

  return {
    episode,
    next,
    streamUrl,
    startAt,
    autoPlay,
    isLoading: canPlay && !usesServerUrl && isPending,
    select,
    playNext,
  };
}
