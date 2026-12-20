import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Genre, GetAllGenresDto } from "../schemas/genre";
import genreKeys from "./genre.keys";
import genreService from "./genre.service";

type GenrePage = { items: Genre[]; totalCount: number };

const ALL_GENRES_LIMIT = 100;

export const genreListRead = (params: GetAllGenresDto = {}): LocalizedRead<GenrePage> => ({
  key: ({ locale }) => genreKeys.listFor(params, locale),
  fetch: (locale) => genreService.getAll(params, locale),
});

const useAllGenres = (options?: LocalizedQueryOptions<GenrePage>) => useLocalizedQuery(genreListRead({ limit: ALL_GENRES_LIMIT }), options);

export default useAllGenres;
