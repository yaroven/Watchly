import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import { CreateGenreDto, Genre, GenreTranslation, GenreTranslationInput, GetAllGenresDto, UpdateGenreDto } from "../schemas/genre";

const prefix = "genres";

interface ApiGenre extends Omit<Genre, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

const mapGenre = (genre: ApiGenre): Genre => ({
  ...genre,
  createdAt: parseApiDate(genre.createdAt),
  updatedAt: parseApiDate(genre.updatedAt),
});

const GenreService = {
  getAll: createOperation(
    async (
      client,
      { page = 1, limit = 100 }: GetAllGenresDto = {},
      locale: ContentLocale,
    ): Promise<{
      items: Genre[];
      totalCount: number;
    }> => {
      const { data } = await client.get<{ items: ApiGenre[]; totalCount: number }>(`/${prefix}`, {
        params: { page, limit },
        ...inLocale(locale),
      });
      return {
        ...data,
        items: data.items.map(mapGenre),
      };
    },
  ),

  create: createOperation(async (client, data: CreateGenreDto): Promise<Genre> => {
    const { data: genre } = await client.post<ApiGenre>(`/${prefix}`, data);
    return mapGenre(genre);
  }),

  update: createOperation(async (client, id: string, data: UpdateGenreDto): Promise<Genre> => {
    const { data: genre } = await client.patch<ApiGenre>(`/${prefix}/${id}`, data);
    return mapGenre(genre);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getTranslations: createOperation(async (client, id: string): Promise<GenreTranslation[]> => {
    const { data } = await client.get<GenreTranslation[]>(`/${prefix}/${id}/translations`);
    return data;
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: GenreTranslationInput): Promise<GenreTranslation> => {
      const { data } = await client.put<GenreTranslation>(`/${prefix}/${id}/translations/${locale}`, translation);
      return data;
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default GenreService;
