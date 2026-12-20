"use client";

import { ADMIN, APP } from "@/shared/lib/routes";
import Role from "@/types/role";
import { AdminPanelSettings as AdminPanelSettingsIcon, Bookmark as BookmarkIcon, Explore as ExploreIcon } from "@mui/icons-material";
import { Box, List, Typography } from "@mui/material";
import { Link, usePathname } from "@shared/i18n/navigation";
import { useViewer } from "@shared/lib/use-viewer";
import { tokens } from "@shared/mui/theme";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ReactNode, useMemo, useRef } from "react";
import NavItem from "./components/NavItem";
import SidebarFrame from "./components/SidebarFrame";
import { useActiveIndicator } from "./useActiveIndicator";

const INDICATOR_HEIGHT = 32;

interface MenuItemConfig {
  key: "discover" | "watchlist" | "admin";
  href: string;
  icon: ReactNode;
  roles?: Role[];
}

const menuItems: MenuItemConfig[] = [
  { key: "discover", href: APP.DISCOVER, icon: <ExploreIcon /> },
  { key: "watchlist", href: APP.WATCHLIST, icon: <BookmarkIcon />, roles: [Role.USER, Role.ADMIN] },
  { key: "admin", href: ADMIN.ROOT, icon: <AdminPanelSettingsIcon />, roles: [Role.ADMIN] },
];

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const t = useTranslations("shared.sidebar");
  const pathname = usePathname();
  const viewer = useViewer();
  const userRole = viewer.status === "signed-in" ? viewer.role : null;

  const visibleItems = useMemo(
    () => menuItems.filter((item) => !item.roles || (userRole !== null && item.roles.includes(userRole))),
    [userRole],
  );

  const activeIndex =
    visibleItems
      .map((item, index) => ({ index, href: item.href }))
      .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0]?.index ?? -1;
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const indicator = useActiveIndicator(activeIndex, listRef, itemRefs, INDICATOR_HEIGHT);

  const itemRefCallbacks = useMemo(
    () =>
      visibleItems.map((_, index) => (el: HTMLAnchorElement | null) => {
        itemRefs.current[index] = el;
      }),
    [visibleItems],
  );

  return (
    <>
      <Box
        sx={{
          py: 4,
          display: "flex",
          justifyContent: "center",
          overflow: "hidden",
          opacity: collapsed ? 0 : 1,
          maxHeight: collapsed ? 0 : 96,
          transition: "opacity 0.2s ease, max-height 0.3s ease",
        }}
      >
        <Link href={APP.DISCOVER} style={{ display: "flex" }}>
          <Image src="/logo.png" alt="Watchly" width={148} height={33} priority />
        </Link>
      </Box>

      <Typography
        sx={{
          px: 3,
          pb: 1,
          fontSize: "14px",
          color: tokens.text.placeholder,
          fontWeight: "700",
          overflow: "hidden",
          opacity: collapsed ? 0 : 1,
          maxHeight: collapsed ? 0 : 30,
          transition: "opacity 0.2s ease, max-height 0.3s ease",
        }}
      >
        {t("menu")}
      </Typography>

      <List ref={listRef} sx={{ py: 0, position: "relative" }}>
        <Box
          sx={{
            position: "absolute",
            left: 0,
            width: "6px",
            height: `${INDICATOR_HEIGHT}px`,
            backgroundColor: "primary.main",
            borderRadius: "0 32px 32px 0",
            transition: "top 0.25s ease, opacity 0.2s ease",
            pointerEvents: "none",
            top: indicator.top,
            opacity: indicator.opacity,
          }}
        />
        {visibleItems.map((item, index) => (
          <NavItem
            key={item.key}
            href={item.href}
            text={t(`nav.${item.key}`)}
            icon={item.icon}
            isActive={index === activeIndex}
            collapsed={collapsed}
            itemRef={itemRefCallbacks[index]}
          />
        ))}
      </List>
    </>
  );
}

export default function Sidebar() {
  return <SidebarFrame Content={SidebarContent} />;
}
