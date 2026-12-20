"use client";

import { Search as SearchIcon } from "@mui/icons-material";
import { Box, Input, InputAdornment, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { usePathname, useRouter } from "@shared/i18n/navigation";
import { ADMIN } from "@shared/lib/routes";
import { inputVariants, tokens } from "@shared/mui/theme";
import Avatar from "@shared/ui/Avatar";
import MenuButton from "@shared/ui/Sidebar/components/MenuButton";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef, useState } from "react";

type SectionLabelKey = "header.sections.dashboard" | "header.sections.titles" | "sidebar.genres" | "sidebar.actors" | "sidebar.users";

const SECTION_LABEL_KEYS: Partial<Record<string, SectionLabelKey>> = {
  dashboard: "header.sections.dashboard",
  titles: "header.sections.titles",
  genres: "sidebar.genres",
  artists: "sidebar.actors",
  users: "sidebar.users",
};

export default function AdminHeader() {
  const t = useTranslations("admin");
  const pathname = usePathname();
  const router = useRouter();
  const [searchValue, setSearchValue] = useState("");
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(([entry]) => {
      root.style.setProperty("--admin-header-h", `${Math.round(entry.borderBoxSize[0]?.blockSize ?? header.offsetHeight)}px`);
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--admin-header-h");
    };
  }, []);

  const segments = pathname.split("/");
  const sectionKey = segments[segments.indexOf("admin") + 1] || "dashboard";
  const currentSection = t(SECTION_LABEL_KEYS[sectionKey] ?? "header.sections.fallback");

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchValue.trim();
    router.push(trimmed ? `${ADMIN.TITLES}?search=${encodeURIComponent(trimmed)}` : ADMIN.TITLES);
  };

  return (
    <Box
      component="header"
      ref={headerRef}
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 30,
        pl: { xs: "16px", md: "32px" },
        pr: { xs: "16px", md: "24px" },
        pt: { xs: "12px", md: "28px" },
        pb: { xs: "12px", md: "24px" },
        backgroundColor: tokens.surface.default,
        borderBottom: "1px solid",
        borderColor: tokens.border.subtle,
      }}
    >
      <Box
        sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: { xs: "12px", md: "24px" }, flexWrap: "wrap" }}
      >
        <MenuButton />
        <Box sx={{ flex: { xs: "1 1 0", md: "0 1 auto" }, minWidth: 0 }}>
          <Typography
            sx={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "text.secondary" }}
          >
            {t("header.panel")}
          </Typography>
          <Typography variant="h4" sx={{ color: tokens.text.primary, mt: "4px" }}>
            {currentSection}
          </Typography>
        </Box>

        <Box sx={{ display: { xs: "contents", md: "flex" }, alignItems: "center", gap: "20px" }}>
          <Box component="form" onSubmit={handleSearchSubmit} sx={{ order: { xs: 1, md: 0 }, flex: { xs: "1 1 100%", md: "0 0 auto" } }}>
            <Input
              disableUnderline
              placeholder={t("header.searchPlaceholder")}
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              startAdornment={
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: tokens.text.secondary }} />
                </InputAdornment>
              }
              sx={{
                ...inputVariants.pill,
                width: { xs: "100%", md: 260 },
                border: "1px solid",
                borderColor: tokens.border.subtle,
                gap: "10px",
              }}
            />
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              pl: { xs: 0, md: "12px" },
              pr: { xs: 0, md: "18px" },
              py: { xs: 0, md: "6px" },
              borderRadius: "999px",
              border: { xs: 0, md: `1px solid ${alpha(tokens.border.subtle, 0.8)}` },
            }}
          >
            <Avatar src="https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg" alt={t("header.avatarAlt")} />
            <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column" }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: tokens.text.primary }}>{t("header.userName")}</Typography>
              <Typography sx={{ fontSize: "14px", color: "text.secondary" }}>{t("header.userRole")}</Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
