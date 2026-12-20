"use client";

import type { Episode } from "@features/episodes";
import { StreamPlayer } from "@features/player";
import type { Season } from "@features/season";
import StreamEpisodesSidebar from "@features/title/components/StreamEpisodesSidebar";
import StreamFilmInfo from "@features/title/components/StreamFilmInfo";
import TitleReviews from "@features/title/components/TitleReviews";
import type { Title } from "@features/title/schemas/title";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useRouter } from "@shared/i18n/navigation";
import { APP } from "@shared/lib/routes";
import { VideoPlayerSkeleton } from "@shared/ui/VideoPlayer";
import { useTranslations } from "next-intl";
import { useSeriesPlayback } from "./use-series-playback";

interface SeriesStreamProps {
  title: Title;
  season: Season;
  episodes: Episode[];
  initialEpisodeUrl?: string;
  initialEpisodeId: string;
}

export default function SeriesStream({ title, season, episodes, initialEpisodeUrl, initialEpisodeId }: SeriesStreamProps) {
  const t = useTranslations("title.episodes");
  const router = useRouter();
  const {
    episode: activeEpisode,
    next,
    streamUrl,
    startAt,
    autoPlay,
    isLoading: isStreamLoading,
    select,
    playNext,
  } = useSeriesPlayback({
    episodes,
    initialEpisodeId,
    initialEpisodeUrl,
  });
  const activeEpisodeId = activeEpisode?.id ?? "";
  const watched = (episode: Episode) => ({ id: episode.id, season: season.number, number: episode.number });
  const subject = {
    titleId: title.id,
    episode: activeEpisode && watched(activeEpisode),
    next: next && watched(next),
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "40px", pb: "64px" }}>
      <Box sx={{ display: "flex", gap: "24px", alignItems: "flex-start", flexWrap: "wrap" }}>
        <Box
          sx={{
            flex: "2 1 500px",
            minWidth: 0,
          }}
        >
          {isStreamLoading ? (
            <VideoPlayerSkeleton />
          ) : streamUrl ? (
            <StreamPlayer
              key={activeEpisodeId}
              src={streamUrl}
              subject={subject}
              startAt={startAt}
              autoPlay={autoPlay}
              onEnded={playNext}
            />
          ) : (
            <Typography sx={{ color: "text.secondary", p: "24px" }}>{t("streamUnavailable")}</Typography>
          )}
        </Box>

        <Box sx={{ flex: "1 1 300px", minWidth: "260px" }}>
          <StreamEpisodesSidebar
            seasonNumber={season.number}
            episodes={episodes}
            currentEpisodeId={activeEpisode?.id ?? ""}
            onSelect={select}
            onSeeAll={() => router.push(`${APP.TITLE(title.id)}#episodes`)}
            posterUrl={season.posterUrl}
          />
        </Box>
      </Box>

      <StreamFilmInfo
        title={title}
        episodeLabel={activeEpisode ? t("streamLabel", { season: season.number, episode: activeEpisode.number }) : undefined}
      />
      <TitleReviews title={title} />
    </Box>
  );
}
