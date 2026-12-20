import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Season } from "../schemas/season";
import seasonKeys from "./season.keys";
import SeasonService from "./season.service";

export const seasonListRead = (titleId: string): LocalizedRead<Season[]> => ({
  key: ({ locale }) => seasonKeys.listFor(titleId, locale),
  fetch: (locale) => SeasonService.getAll(titleId, locale),
});

const useSeasons = (titleId: string, options?: LocalizedQueryOptions<Season[]>) => useLocalizedQuery(seasonListRead(titleId), options);

export default useSeasons;
