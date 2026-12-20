"use client";

import Box from "@mui/material/Box";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import { tokens } from "@shared/mui/theme";
import { type ComponentType, type ReactNode, useId } from "react";

interface FilterFieldProps {
  icon: ComponentType<SvgIconProps>;
  label: string;
  primary?: boolean;
  children: ReactNode;
}

export default function FilterField({ icon: Icon, label, primary = false, children }: FilterFieldProps) {
  const labelId = useId();

  return (
    <Box role="group" aria-labelledby={labelId} sx={{ minWidth: 0, opacity: primary ? 1 : 0.9 }}>
      <Box
        component="span"
        id={labelId}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          mb: "8px",
          color: tokens.text.secondary,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          fontSize: "11px",
          fontWeight: 700,
        }}
      >
        <Icon sx={{ fontSize: 14 }} />
        {label}
      </Box>
      {children}
    </Box>
  );
}
