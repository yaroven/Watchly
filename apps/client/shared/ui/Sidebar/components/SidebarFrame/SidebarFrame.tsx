"use client";

import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import useMediaQuery from "@mui/material/useMediaQuery";
import { tokens } from "@shared/mui/theme";
import type { ComponentType } from "react";
import { useSidebarStore } from "../../sidebar-store";
import CollapseButton from "../CollapseButton";

const BORDER_GRADIENT = `linear-gradient(180deg, #6e6e6e 0%, rgba(178, 178, 178, 0.12) 100%)`;

const paperSx = { boxSizing: "border-box", backgroundColor: tokens.surface.default, backgroundImage: "none", color: "text.primary" };

interface SidebarFrameProps {
  Content: ComponentType<{ collapsed: boolean }>;
}

export default function SidebarFrame({ Content }: SidebarFrameProps) {
  const collapsed = useSidebarStore((state) => state.collapsed);
  const toggle = useSidebarStore((state) => state.toggle);
  const drawerOpen = useSidebarStore((state) => state.drawerOpen);
  const closeDrawer = useSidebarStore((state) => state.closeDrawer);
  const isWide = useMediaQuery((theme) => theme.breakpoints.up("md"));
  const width = collapsed ? "clamp(56px, 6vw, 64px)" : "clamp(200px, 18vw, 240px)";

  return (
    <>
      <Drawer
        variant="temporary"
        open={drawerOpen && !isWide}
        onClose={closeDrawer}
        sx={{ "& .MuiDrawer-paper": { ...paperSx, width: "min(280px, 84vw)" } }}
      >
        <Box
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) closeDrawer();
          }}
          sx={{ display: "flex", flexDirection: "column", flex: 1 }}
        >
          <Content collapsed={false} />
        </Box>
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width,
          flexShrink: 0,
          transition: "width 0.3s ease",
          "& .MuiDrawer-paper": { ...paperSx, width, border: "none", transition: "width 0.3s ease", overflow: "visible" },
        }}
      >
        <Box sx={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "1px", background: BORDER_GRADIENT, zIndex: 1 }} />
        <CollapseButton collapsed={collapsed} onToggle={toggle} />
        <Content collapsed={collapsed} />
      </Drawer>
    </>
  );
}
