import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { CastCredit } from "../schemas/title";
import titleKeys from "./title.keys";
import titleService from "./title.service";

export const titleCastRead = (id: string): LocalizedRead<CastCredit[]> => ({
  key: ({ locale }) => titleKeys.castFor(id, locale),
  fetch: (locale) => titleService.getCast(id, locale),
});

const useTitleCast = (id: string, options?: LocalizedQueryOptions<CastCredit[]>) => useLocalizedQuery(titleCastRead(id), options);

export default useTitleCast;
