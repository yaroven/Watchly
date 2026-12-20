"use client";

import FilterAltIcon from "@mui/icons-material/FilterAlt";
import ReplayIcon from "@mui/icons-material/Replay";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { tokens } from "@shared/mui/theme";
import Button from "@shared/ui/Button";
import GradientCard from "@shared/ui/GradientCard";
import type { ReactNode } from "react";

interface FilterPanelProps {
  heading: string;
  resetLabel: string;
  found: string;
  hint: string;
  hasActiveFilters: boolean;
  onReset: () => void;
  columns: Partial<Record<"xs" | "md" | "lg", string>>;
  children: ReactNode;
}

export default function FilterPanel({ heading, resetLabel, found, hint, hasActiveFilters, onReset, columns, children }: FilterPanelProps) {
  return (
    <GradientCard radius={24} sx={{ width: "100%", p: "28px" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", mb: "24px" }}>
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: "12px", color: "text.secondary" }}>
          <FilterAltIcon sx={{ fontSize: 20 }} />
          <Typography sx={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{heading}</Typography>
        </Box>

        {hasActiveFilters && (
          <Button variant="outlined" size="small" onClick={onReset} startIcon={<ReplayIcon sx={{ fontSize: 16 }} />}>
            {resetLabel}
          </Button>
        )}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", ...columns },
          columnGap: "18px",
          rowGap: "20px",
          alignItems: "start",
        }}
      >
        {children}
      </Box>

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          mt: "24px",
          pt: "20px",
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography sx={{ fontWeight: 700, color: "text.secondary" }}>{found}</Typography>
        <Typography sx={{ fontSize: "14px", color: tokens.text.placeholder }}>{hint}</Typography>
      </Box>
    </GradientCard>
  );
}
