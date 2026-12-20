import ExpandMore from "@mui/icons-material/ExpandMore";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Link } from "@shared/i18n/navigation";
import { APP } from "@shared/lib/routes";
import { tokens } from "@shared/mui/theme";
import { getTranslations } from "next-intl/server";
import Image from "next/image";

const NAV_LINKS = ["home", "about", "contact"] as const;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("pages.authLayout");

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", backgroundColor: tokens.surface.paper }}>
      <Box
        sx={{
          position: "relative",
          height: "100vh",
          flex: "0 1 auto",
          minWidth: 0,
          display: { xs: "none", md: "block" },
          overflow: "hidden",
        }}
      >
        <Image
          src="/LoginBreakingBad.png"
          alt=""
          width={832}
          height={1024}
          priority
          style={{ height: "100%", width: "auto", display: "block", objectFit: "contain", maxWidth: "none" }}
        />

        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            gap: "32px",
            px: "48px",
            py: "32px",
          }}
        >
          {NAV_LINKS.map((key) => (
            <Typography key={key} sx={{ fontWeight: 700, fontSize: "16px", color: tokens.text.primary, cursor: "default" }}>
              {t(`nav.${key}`)}
            </Typography>
          ))}

          <Box sx={{ display: "flex", alignItems: "center", gap: "4px", fontWeight: 700, color: tokens.text.primary, cursor: "default" }}>
            {t("language")}
            <ExpandMore sx={{ fontSize: "18px" }} />
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          position: "relative",
          flex: { xs: "1 1 auto", md: "1 0 45%" },
          minWidth: { xs: 0, md: "480px" },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: "center",
          justifyContent: "center",
          gap: { xs: "24px", md: 0 },
          p: { xs: "24px 16px", md: "32px" },
        }}
      >
        <Box sx={{ position: { md: "absolute" }, top: 32, right: 48 }}>
          <Link href={APP.DISCOVER} style={{ display: "flex" }}>
            <Image src="/logo.png" alt="Watchly" width={140} height={31} />
          </Link>
        </Box>
        {children}
      </Box>
    </Box>
  );
}
