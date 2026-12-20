"use client";

import { TitleType } from "@/features/title/schemas/title";
import TranscodingStatus from "@/types/transcoding-status";
import CategoryIcon from "@mui/icons-material/Category";
import FlagIcon from "@mui/icons-material/Flag";
import MenuItem from "@mui/material/MenuItem";
import MuiSelect from "@mui/material/Select";
import { selectMenuProps, selectSx } from "@shared/mui/select";
import FilterPanel, { FilterField, FilterSearch } from "@shared/ui/FilterPanel";
import { useTranslations } from "next-intl";
import { TitlesPageFilters } from "../../types";

interface TitlesFiltersPanelProps {
  searchString: string;
  typeFilter: TitleType | "";
  statusFilter: TranscodingStatus | "";
  totalCount: number;
  hasActiveFilters: boolean;
  onUpdateFilters: (filters: TitlesPageFilters) => void;
  onResetFilters: () => void;
}

export default function TitlesFiltersPanel({
  searchString,
  typeFilter,
  statusFilter,
  totalCount,
  hasActiveFilters,
  onUpdateFilters,
  onResetFilters,
}: TitlesFiltersPanelProps) {
  const t = useTranslations("title.library.filters");
  const tStatus = useTranslations("title.admin.status");

  return (
    <FilterPanel
      heading={t("heading")}
      resetLabel={t("reset")}
      found={t("found", { count: totalCount })}
      hint={t("hint")}
      hasActiveFilters={hasActiveFilters}
      onReset={onResetFilters}
      columns={{ md: "repeat(2, minmax(0, 1fr))", lg: "minmax(0, 2.1fr) repeat(2, minmax(160px, 1fr))" }}
    >
      <FilterSearch
        label={t("search")}
        placeholder={t("searchPlaceholder")}
        value={searchString}
        onChange={(search) => onUpdateFilters({ search })}
      />
      <FilterField icon={CategoryIcon} label={t("type")}>
        <MuiSelect
          fullWidth
          displayEmpty
          value={typeFilter}
          onChange={(e) => onUpdateFilters({ type: e.target.value as TitleType | "" })}
          MenuProps={selectMenuProps}
          sx={selectSx}
        >
          <MenuItem value="">{t("allTypes")}</MenuItem>
          <MenuItem value={TitleType.MOVIE}>{t("movies")}</MenuItem>
          <MenuItem value={TitleType.SERIES}>{t("series")}</MenuItem>
        </MuiSelect>
      </FilterField>
      <FilterField icon={FlagIcon} label={t("status")}>
        <MuiSelect
          fullWidth
          displayEmpty
          value={statusFilter}
          onChange={(e) => onUpdateFilters({ status: e.target.value as TranscodingStatus | "" })}
          MenuProps={selectMenuProps}
          sx={selectSx}
        >
          <MenuItem value="">{t("allStatuses")}</MenuItem>
          <MenuItem value={TranscodingStatus.COMPLETED}>{tStatus("COMPLETED")}</MenuItem>
          <MenuItem value={TranscodingStatus.PROCESSING}>{tStatus("PROCESSING")}</MenuItem>
          <MenuItem value={TranscodingStatus.PENDING}>{tStatus("PENDING")}</MenuItem>
          <MenuItem value={TranscodingStatus.FAILED}>{tStatus("FAILED")}</MenuItem>
        </MuiSelect>
      </FilterField>
    </FilterPanel>
  );
}
