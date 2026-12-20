"use client";

import { APP } from "@/shared/lib/routes";
import { Box, Tab } from "@mui/material";
import Tabs from "@mui/material/Tabs";
import { Link, usePathname, useRouter } from "@shared/i18n/navigation";
import Avatar from "@shared/ui/Avatar";
import MenuButton from "@shared/ui/Sidebar/components/MenuButton";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Notification from "./components/Notification";
import SearchBar from "./components/SearchBar";

export default function Header() {
  const t = useTranslations("shared.header");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSearchPage = pathname === APP.SEARCH();
  const [query, setQuery] = useState(() => (isSearchPage ? (searchParams.get("q") ?? "") : ""));

  const submitSearch = () => {
    const trimmed = query.trim();
    if (trimmed) router.push(APP.SEARCH({ q: trimmed }));
  };

  const navItems = [
    { label: t("nav.all"), href: APP.DISCOVER },
    { label: t("nav.movies"), href: APP.MOVIES },
    { label: t("nav.series"), href: APP.SERIES_LIST },
    { label: t("nav.genres"), href: APP.GENRES },
  ];
  const activeTab =
    navItems.filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]
      ?.href ?? false;

  return (
    <Box
      sx={{
        pl: { xs: "16px", md: "32px" },
        pr: { xs: "16px", md: "24px" },
        pt: { xs: "12px", md: "32px" },
        pb: { xs: "16px", md: "24px" },
        display: "flex",
        flexDirection: { xs: "column-reverse", lg: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "stretch", lg: "center" },
        gap: { xs: "8px", md: "16px" },
      }}
    >
      <Tabs value={activeTab} variant="scrollable" scrollButtons={false}>
        {navItems.map((item) => (
          <Tab
            key={item.href}
            sx={{ px: "11px", py: "9px", fontSize: { xs: "16px", md: "20px" }, minWidth: "auto", width: "fit-content" }}
            label={item.label}
            value={item.href}
            href={item.href}
            component={Link}
          />
        ))}
      </Tabs>
      <Box sx={{ display: "flex", flexDirection: "row", alignItems: "center", gap: { xs: "12px", md: "20px" } }}>
        <MenuButton />
        <SearchBar
          key={isSearchPage ? searchParams.toString() : "idle"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitSearch();
          }}
        />
        <Notification hasNotifications={false} />
        <Avatar src="https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg" alt={t("profileAlt")} />
      </Box>
    </Box>
  );
}
