"use client";

import { Search as SearchIcon } from "@mui/icons-material";
import Input, { InputProps } from "@mui/material/Input";
import InputAdornment from "@mui/material/InputAdornment";
import { inputVariants, tokens } from "@shared/mui/theme";
import { useTranslations } from "next-intl";

interface SearchBarProps extends Pick<InputProps, "value" | "onChange" | "onKeyDown"> {
  placeholder?: string;
}

export default function SearchBar({ placeholder, ...rest }: SearchBarProps) {
  const t = useTranslations("shared.header");
  return (
    <Input
      disableUnderline
      placeholder={placeholder ?? t("searchPlaceholder")}
      startAdornment={
        <InputAdornment position="start">
          <SearchIcon sx={{ color: tokens.text.secondary }} />
        </InputAdornment>
      }
      sx={{
        ...inputVariants.pill,
        height: 48,
        width: { xs: "auto", lg: 320 },
        flex: { xs: "1 1 0", lg: "0 0 auto" },
        minWidth: 0,
        borderRadius: "16px",
        backgroundColor: "#141414",
        border: `1px solid ${tokens.border.subtle}`,
        gap: "10px",
      }}
      {...rest}
    />
  );
}
