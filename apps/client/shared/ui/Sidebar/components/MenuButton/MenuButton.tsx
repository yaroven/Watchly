"use client";

import MenuIcon from "@mui/icons-material/Menu";
import IconButton from "@mui/material/IconButton";
import { useTranslations } from "next-intl";
import { useSidebarStore } from "../../sidebar-store";

export default function MenuButton() {
  const t = useTranslations("shared.sidebar");
  const drawerOpen = useSidebarStore((state) => state.drawerOpen);
  const openDrawer = useSidebarStore((state) => state.openDrawer);

  return (
    <IconButton
      onClick={openDrawer}
      aria-label={t("open")}
      aria-expanded={drawerOpen}
      sx={{ display: { md: "none" }, width: 44, height: 44, ml: "-10px", color: "text.primary" }}
    >
      <MenuIcon />
    </IconButton>
  );
}
