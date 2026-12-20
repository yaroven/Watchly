"use client";

import Role from "@/types/role";
import ShieldIcon from "@mui/icons-material/Shield";
import MenuItem from "@mui/material/MenuItem";
import MuiSelect from "@mui/material/Select";
import { selectMenuProps, selectSx } from "@shared/mui/select";
import FilterPanel, { FilterField, FilterSearch } from "@shared/ui/FilterPanel";
import { useTranslations } from "next-intl";
import { UsersPageFilters } from "../../types";

interface UsersFiltersPanelProps {
  searchString: string;
  roleFilter: Role | "";
  totalCount: number;
  hasActiveFilters: boolean;
  onUpdateFilters: (filters: UsersPageFilters) => void;
  onResetFilters: () => void;
}

export default function UsersFiltersPanel({
  searchString,
  roleFilter,
  totalCount,
  hasActiveFilters,
  onUpdateFilters,
  onResetFilters,
}: UsersFiltersPanelProps) {
  const t = useTranslations("user");

  return (
    <FilterPanel
      heading={t("filters.title")}
      resetLabel={t("filters.reset")}
      found={t("filters.found", { count: totalCount })}
      hint={t("filters.hint")}
      hasActiveFilters={hasActiveFilters}
      onReset={onResetFilters}
      columns={{ md: "minmax(0, 2.4fr) minmax(160px, 1fr)" }}
    >
      <FilterSearch
        label={t("filters.searchLabel")}
        placeholder={t("filters.searchPlaceholder")}
        value={searchString}
        onChange={(search) => onUpdateFilters({ search })}
      />
      <FilterField icon={ShieldIcon} label={t("filters.roleLabel")}>
        <MuiSelect
          fullWidth
          displayEmpty
          value={roleFilter}
          onChange={(e) => onUpdateFilters({ role: e.target.value as Role | "" })}
          MenuProps={selectMenuProps}
          sx={selectSx}
        >
          <MenuItem value="">{t("filters.allRoles")}</MenuItem>
          <MenuItem value={Role.ADMIN}>{t(`role.${Role.ADMIN}`)}</MenuItem>
          <MenuItem value={Role.USER}>{t(`role.${Role.USER}`)}</MenuItem>
        </MuiSelect>
      </FilterField>
    </FilterPanel>
  );
}
