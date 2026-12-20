import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Season } from "../schemas/season";
import seasonKeys from "./season.keys";
import SeasonService from "./season.service";

export const seasonRead = (id: string): LocalizedRead<Season> => ({
  key: ({ locale }) => seasonKeys.detailFor(id, locale),
  fetch: (locale) => SeasonService.getById(id, locale),
});

const useSeason = (id: string, options?: LocalizedQueryOptions<Season>) => useLocalizedQuery(seasonRead(id), options);

export default useSeason;
