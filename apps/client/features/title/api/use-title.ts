import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Title } from "../schemas/title";
import titleKeys from "./title.keys";
import titleService from "./title.service";

export const titleRead = (id: string): LocalizedRead<Title> => ({
  key: ({ locale, viewerKey }) => titleKeys.detailFor(id, viewerKey, locale),
  fetch: (locale) => titleService.getById(id, locale),
});

const useTitle = (id: string, options?: LocalizedQueryOptions<Title>) => useLocalizedQuery(titleRead(id), options);

export default useTitle;
