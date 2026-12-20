"use client";

import { CardTitle } from "@/features/title/schemas/title";
import { APP } from "@/shared/lib/routes";
import TitleCard, { type CardPlayback } from "@features/title/components/TitleCard";
import { ArrowForward as ArrowForwardIcon } from "@mui/icons-material";
import { Box } from "@mui/material";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { useRouter } from "@shared/i18n/navigation";
import { tokens } from "@shared/mui/theme";
import { useTranslations } from "next-intl";

interface CatalogProps {
  title: string;
  items: (CardTitle & { playback?: CardPlayback })[];
  onViewAll?: () => void;
  viewAllLabel?: string;
  bleed?: boolean;
  bleedSize?: number;
  isLoading?: boolean;
  skeletonCount?: number;
}

function TitleCardSkeleton() {
  return (
    <Skeleton
      variant="rounded"
      sx={{ width: "clamp(150px, 13vw, 260px)", aspectRatio: "177 / 246", borderRadius: "8px", bgcolor: "#232323" }}
    />
  );
}

export default function Catalog({
  items,
  title,
  onViewAll,
  viewAllLabel,
  bleed = false,
  bleedSize = 24,
  isLoading = false,
  skeletonCount = 6,
}: CatalogProps) {
  const t = useTranslations("title.catalog");
  const router = useRouter();
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
        {title && (
          <Typography component="span" sx={{ minWidth: 0, fontSize: { xs: 20, sm: 24 }, fontWeight: 700, color: tokens.text.primary }}>
            {title}
          </Typography>
        )}

        {onViewAll && (
          <Box
            component="button"
            type="button"
            onClick={onViewAll}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              px: 0,
              border: "none",
              background: "none",
              font: "inherit",
              fontSize: "16px",
              whiteSpace: "nowrap",
              color: tokens.text.primary,
              cursor: "pointer",
              transition: "color .15s ease-out",
              ":hover": { color: "primary.main" },
              ":hover .catalog-view-all-arrow": { transform: "translateX(3px)" },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                ":hover .catalog-view-all-arrow": { transform: "none" },
              },
            }}
          >
            {viewAllLabel ?? t("viewAll")}
            <ArrowForwardIcon
              className="catalog-view-all-arrow"
              sx={{ fontSize: "20px", color: "primary.main", transition: "transform .15s ease-out" }}
            />
          </Box>
        )}
      </Box>
      <Box
        sx={{
          display: "flex",
          gap: "16px",
          overflowX: "auto",
          marginRight: bleed ? { xs: "-16px", md: `-${bleedSize}px` } : 0,
          paddingRight: bleed ? { xs: "16px", md: `${bleedSize}px` } : 0,
          "& > *": { flexShrink: 0 },
          pb: "8px",
          scrollSnapType: "x proximity",
          "& > * ": { scrollSnapAlign: "start" },
          scrollbarWidth: "thin",
          scrollbarColor: `${tokens.surface.fill} transparent`,
          "&::-webkit-scrollbar": { height: "6px" },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": { background: tokens.surface.fill, borderRadius: "3px" },
          "&::-webkit-scrollbar-thumb:hover": { background: "#4a4a4a" },
        }}
      >
        {isLoading
          ? Array.from({ length: skeletonCount }, (_, index) => <TitleCardSkeleton key={index} />)
          : items.map((item) => (
              <TitleCard key={item.id} onClick={() => router.push(item.playback?.href ?? APP.TITLE(item.id))} {...item}></TitleCard>
            ))}
      </Box>
    </Box>
  );
}
