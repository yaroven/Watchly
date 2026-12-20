"use client";

import AddIcon from "@mui/icons-material/Add";
import SyncIcon from "@mui/icons-material/Sync";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { tokens } from "@shared/mui/theme";
import Button from "@shared/ui/Button";
import { useTranslations } from "next-intl";

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

interface TitlesPageHeroProps {
  onCreate: () => void;
  onSyncAllRatings: () => void;
  isSyncingAllRatings: boolean;
}

export default function TitlesPageHero({ onCreate, onSyncAllRatings, isSyncingAllRatings }: TitlesPageHeroProps) {
  const t = useTranslations("title.library.hero");

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        justifyContent: "space-between",
        alignItems: "flex-start",
        width: "100%",
        gap: "24px",
        pb: "28px",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Box>
        <Typography component="h1" variant="h2" sx={{ color: tokens.text.primary }}>
          {t("heading")}
        </Typography>
        <Typography sx={{ mt: "14px", maxWidth: "640px", color: "text.secondary" }}>{t("subheading")}</Typography>
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
        <Button
          variant="outlined"
          onClick={onSyncAllRatings}
          disabled={isSyncingAllRatings}
          startIcon={<SyncIcon sx={{ fontSize: 20, animation: isSyncingAllRatings ? `${spin} 1s linear infinite` : "none" }} />}
        >
          {isSyncingAllRatings ? t("syncing") : t("syncAll")}
        </Button>

        <Button variant="contained" onClick={onCreate} startIcon={<AddIcon sx={{ fontSize: 22 }} />}>
          {t("addNew")}
        </Button>
      </Box>
    </Box>
  );
}
