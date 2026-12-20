"use client";

import SearchIcon from "@mui/icons-material/Search";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { inputVariants, tokens } from "@shared/mui/theme";
import FilterField from "./FilterField";

interface FilterSearchProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export default function FilterSearch({ label, placeholder, value, onChange }: FilterSearchProps) {
  return (
    <FilterField icon={SearchIcon} label={label} primary>
      <TextField
        variant="standard"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        fullWidth
        slotProps={{
          input: {
            disableUnderline: true,
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 22, color: tokens.text.placeholder }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{ "& .MuiInputBase-root": { ...inputVariants.pill, height: 48, fontSize: "16px" } }}
      />
    </FilterField>
  );
}
