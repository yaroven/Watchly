"use client";

import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { APP } from "@shared/lib/routes";
import { tokens } from "@shared/mui/theme";
import Button from "@shared/ui/Button";
import { useTranslations } from "next-intl";

interface ErrorScreenProps {
  onRetry: () => void;
  isRetrying?: boolean;
  homeHref?: string;
}

export default function ErrorScreen({ onRetry, isRetrying = false, homeHref = APP.DISCOVER }: ErrorScreenProps) {
  const t = useTranslations("pages.error");
  const tCommon = useTranslations("common");

  return (
    <Box role="alert" sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "70vh", px: "16px", py: "48px" }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: "24px", alignItems: "center", textAlign: "center", maxWidth: 460 }}>
        <Box
          sx={{
            width: 58,
            height: 58,
            display: "grid",
            placeItems: "center",
            borderRadius: "18px",
            backgroundColor: alpha(tokens.feedback.error, 0.16),
          }}
        >
          <ReportProblemIcon sx={{ fontSize: "28px", color: tokens.feedback.error }} />
        </Box>

        <Typography component="h1" sx={{ fontSize: "24px", fontWeight: 700, color: tokens.text.primary }}>
          {t("heading")}
        </Typography>
        <Typography sx={{ fontSize: "14px", color: tokens.text.secondary, lineHeight: 1.5 }}>{t("description")}</Typography>

        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "12px" }}>
          <Button variant="outlined" href={homeHref}>
            {tCommon("goHome")}
          </Button>
          <Button onClick={onRetry} disabled={isRetrying}>
            {tCommon("tryAgain")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
