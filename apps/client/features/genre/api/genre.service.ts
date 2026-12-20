import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { nameTranslationSchema, pageSchema } from "@shared/api/response-schemas";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import {
  CreateGenreDto,
  Genre,
  genreSchema,
  GenreTranslation,
  GenreTranslationInput,
  GetAllGenresDto,
  UpdateGenreDto,
} from "../schemas/genre";

const prefix = "genres";

const genrePageSchema = pageSchema(genreSchema);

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
      return parseResponse(
        genrePageSchema,
        await client.get(`/${prefix}`, {
          params: { page, limit },
          ...inLocale(locale),
        }),
      );
    },
  ),

  create: createOperation(async (client, data: CreateGenreDto): Promise<Genre> => {
    return parseResponse(genreSchema, await client.post(`/${prefix}`, data));
  }),

  update: createOperation(async (client, id: string, data: UpdateGenreDto): Promise<Genre> => {
    return parseResponse(genreSchema, await client.patch(`/${prefix}/${id}`, data));
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getTranslations: createOperation(async (client, id: string): Promise<GenreTranslation[]> => {
    return parseResponse(nameTranslationSchema.array(), await client.get(`/${prefix}/${id}/translations`));
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: GenreTranslationInput): Promise<GenreTranslation> => {
      return parseResponse(nameTranslationSchema, await client.put(`/${prefix}/${id}/translations/${locale}`, translation));
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default GenreService;
