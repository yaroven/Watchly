"use client";
import Box from "@mui/material/Box";
import { tokens } from "@shared/mui/theme";
import Image from "next/image";

interface AvatarProps {
  src: string | null;
  alt: string;
  size?: number;
}

export default function Avatar({ src, alt, size = 48 }: AvatarProps) {
  return (
    <Box
      sx={{
        position: "relative",
        flexShrink: 0,
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "100%",
        overflow: "hidden",
        border: "1px solid",
        borderColor: "primary.main",
      }}
    >
      {src ? (
        <Image fill sizes={`${size}px`} src={src} alt={alt} style={{ objectFit: "cover" }} />
      ) : (
        <Box
          role="img"
          aria-label={alt}
          sx={{
            height: "100%",
            display: "grid",
            placeItems: "center",
            backgroundColor: tokens.surface.fill,
            color: tokens.text.field,
            fontSize: `${size * 0.42}px`,
            fontWeight: 600,
          }}
        >
          {alt.trim().charAt(0).toLocaleUpperCase()}
        </Box>
      )}
    </Box>
  );
}
