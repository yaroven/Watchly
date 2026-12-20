import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { GetAllTitlesDto, Title } from "../schemas/title";
import titleKeys from "./title.keys";
import titleService from "./title.service";

type TitlePage = { items: Title[]; totalCount: number };

export const titleListRead = (params: GetAllTitlesDto = {}): LocalizedRead<TitlePage> => ({
  key: ({ locale, viewerKey }) => titleKeys.listFor(params, viewerKey, locale),
  fetch: (locale) => titleService.getAll(params, locale),
});

const useTitles = (params: GetAllTitlesDto = {}, options?: LocalizedQueryOptions<TitlePage>) =>
  useLocalizedQuery(titleListRead(params), options);

export default useTitles;
