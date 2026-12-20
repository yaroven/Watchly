import { apiDateSchema, contentLocaleSchema } from "@shared/api/response-schemas";
import type { ContentTranslation } from "@shared/lib/content-locale";
import { z } from "zod";

export const genreSchema = z.object({
  id: z.string(),
  createdAt: apiDateSchema,
  updatedAt: apiDateSchema,
  name: z.string(),
  titleCount: z.number().optional(),
  content: contentLocaleSchema,
});

export type Genre = z.infer<typeof genreSchema>;

export interface GetAllGenresDto {
  page?: number;
  limit?: number;
}

export interface CreateGenreDto {
  name: string;
}

export type UpdateGenreDto = CreateGenreDto;

export interface GenreTranslationInput {
  name: string;
}

export type GenreTranslation = ContentTranslation<GenreTranslationInput>;

export const GENRE_TRANSLATION_LIMITS = { name: 100 } as const;
