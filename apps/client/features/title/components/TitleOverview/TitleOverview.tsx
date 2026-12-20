"use client";

import { useTitleEngagement } from "@/features/title-engagement";
import { ExternalRatingSource, type Title, TitleType } from "@/features/title/schemas/title";
import { getOptimizedImageSrc } from "@/shared/lib/get-optimized-image-src";
import { releaseYear } from "@features/title/lib/release-date";
import { resumeLink, useWatchEntries } from "@features/watch-progress";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { IMDB, Metacritic, RottenTomatoes, WMovie } from "@shared/assets/icons";
import { useRouter } from "@shared/i18n/navigation";
import { APP } from "@shared/lib/routes";
import { tokens } from "@shared/mui/theme";
import Button from "@shared/ui/Button";
import CustomIcon from "@shared/ui/CustomIcon";
import InvertedCornerBox from "@shared/ui/InvertedCornerBox";
import { useTranslations } from "next-intl";
import Image from "next/image";

interface TitleOverviewProps {
  title: Title;
}

const SCORE_ROWS: { key: "imdb" | "rottenTomatoes" | "metacritic" | "tmovie"; icon: typeof IMDB; source: ExternalRatingSource | null }[] = [
  { key: "imdb", icon: IMDB, source: ExternalRatingSource.IMDB },
  { key: "rottenTomatoes", icon: RottenTomatoes, source: ExternalRatingSource.ROTTEN_TOMATOES },
  { key: "tmovie", icon: WMovie, source: null },
  { key: "metacritic", icon: Metacritic, source: ExternalRatingSource.METACRITIC },
];

export default function TitleOverview({ title }: TitleOverviewProps) {
  const t = useTranslations("title");
  const router = useRouter();
  const { data: liveEngagement } = useTitleEngagement(title.id);
  const ratingSummary = liveEngagement ?? title.engagement;
  const ratingBySource = new Map(title.externalRatings.map((rating) => [rating.source, rating.rating]));
  const isSeries = title.type === TitleType.SERIES;
  const posterSrc = getOptimizedImageSrc(title.posterUrl);
  const watchEntry = useWatchEntries().find((entry) => entry.titleId === title.id);
  const handlePlay = () => router.push(watchEntry ? resumeLink(watchEntry) : APP.WATCH(title.id));
  const resumeLabel = watchEntry?.episode
    ? t("overview.resumeEpisode", {
        code: t("episodes.shortCode", { season: watchEntry.episode.season, episode: watchEntry.episode.number }),
      })
    : t("overview.resume");
  const startLabel = isSeries ? t("overview.playLastEpisode") : t("overview.play");
  return (
    <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" } }}>
      <InvertedCornerBox
        corners={["top left", "top right", "bottom left", "bottom right"]}
        omitBorderSide="right"
        sx={{
          borderRadius: "36px",
          border: `2px solid ${tokens.border.faint}`,
          width: { xs: "100%", sm: "clamp(260px, 28vw, 418px)" },
          aspectRatio: { xs: "10 / 11", sm: "418 / 611" },
          flexShrink: 0,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Image
          src={posterSrc}
          alt={title.name}
          fill
          sizes="(max-width: 600px) 100vw, (max-width: 900px) 260px, 28vw"
          style={{ objectFit: "cover" }}
          priority
        />
      </InvertedCornerBox>

      <InvertedCornerBox
        corners={["top left", "top right", "bottom left", "bottom right"]}
        omitBorderSide="left"
        sx={{
          position: "relative",
          overflow: "hidden",
          paddingX: { xs: "24px", sm: "32px" },
          paddingY: { xs: "44px", sm: "60px", md: "108px" },
          borderRadius: "36px",
          border: `2px solid ${tokens.border.faint}`,
          backgroundColor: "transparent",
          flex: 1,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: { xs: "36px", sm: 0 },
            right: { xs: "36px", sm: "auto" },
            bottom: { xs: "auto", sm: 0 },
            borderLeft: { xs: 0, sm: "2px dashed #B2B2B2" },
            borderTop: { xs: "2px dashed #B2B2B2", sm: 0 },
            zIndex: 2,
          }}
        />

        <Box sx={{ height: "100%", display: "flex", flexDirection: "column", gap: "32px" }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: "12px" }}>
              <Typography component="h1" variant="h2" sx={{ color: tokens.text.primary }}>
                {title.name}
              </Typography>
              {title.releaseDate && (
                <Typography component="span" sx={{ fontSize: "18px", color: "text.secondary" }}>
                  ({releaseYear(title)}
                  {isSeries ? "-" : ""})
                </Typography>
              )}
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: "10px", color: "text.secondary", fontSize: "14px" }}>
              <Typography component="span" sx={{ fontSize: "inherit" }}>
                {isSeries ? t("overview.tvSeries") : t("type.MOVIE")}
              </Typography>
              <Box component="span" sx={{ width: "4px", height: "4px", borderRadius: "50%", bgcolor: "text.secondary" }} />
              <Typography component="span" sx={{ fontSize: "inherit" }}>
                {t("overview.runtime", { minutes: title.runtime })}
              </Typography>
              <Box component="span" sx={{ width: "4px", height: "4px", borderRadius: "50%", bgcolor: "text.secondary" }} />
              <Typography component="span" sx={{ fontSize: "inherit" }}>
                {t(`ageRating.${title.ageRating}`)}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: { xs: "24px", sm: 0 }, flex: "1" }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: "20px", flex: 1, minWidth: 0 }}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {title.genres.map((genre) => (
                  <Chip key={genre.id} label={genre.name} sx={{ height: "32px" }} />
                ))}
              </Box>

              <Typography sx={{ color: "text.secondary", fontSize: "16px", lineHeight: 1.6, maxWidth: "560px" }}>
                {title.description || t("engagement.descriptionPlaceholder")}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "row", sm: "column" },
                flexWrap: "wrap",
                gap: { xs: "12px 20px", sm: "14px" },
                flexShrink: 0,
              }}
            >
              {SCORE_ROWS.map(({ key, icon, source }) => {
                const isPercent = source === ExternalRatingSource.ROTTEN_TOMATOES || source === ExternalRatingSource.METACRITIC;
                const value = source ? ratingBySource.get(source) : (ratingSummary?.averageScore ?? undefined);

                return (
                  <Box key={key} sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "8px" }}>
                    <Typography
                      component="span"
                      sx={{ fontSize: "16px", fontWeight: 600, color: tokens.text.primary, whiteSpace: "nowrap" }}
                    >
                      {value === undefined ? (
                        "-"
                      ) : (
                        <>
                          {isPercent ? Math.round(value) : value.toFixed(1)}
                          <Typography component="span" sx={{ fontSize: "11px", fontWeight: 400, color: "text.secondary" }}>
                            {isPercent ? "%" : "/10"}
                          </Typography>
                        </>
                      )}
                    </Typography>
                    <CustomIcon icon={icon} sx={{ fontSize: key === "imdb" ? "26px" : "22px", flexShrink: 0 }} />
                  </Box>
                );
              })}
            </Box>
          </Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: "12px", "& > *": { flex: { xs: "1 1 auto", sm: "0 1 auto" } } }}>
            <Button variant="contained" onClick={handlePlay}>
              {watchEntry ? resumeLabel : startLabel}
            </Button>
            {title.trailerUrl && (
              <Button variant="outlined" href={title.trailerUrl} target="_blank" rel="noopener noreferrer">
                {t("overview.watchTrailer")}
              </Button>
            )}
          </Box>
        </Box>
      </InvertedCornerBox>
    </Box>
  );
}
