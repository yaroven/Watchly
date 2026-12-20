import { apiDateSchema } from "@shared/api/response-schemas";
import type { useTranslations } from "next-intl";
import { z } from "zod";

export const artistSchema = z.object({
  id: z.string(),
  createdAt: apiDateSchema,
  updatedAt: apiDateSchema,
  name: z.string(),
  photoUrl: z.string().nullable(),
});

export type Artist = z.infer<typeof artistSchema>;

export interface GetAllArtistsDto {
  page?: number;
  limit?: number;
  searchString?: string;
}

export interface CreateArtistDto {
  name: string;
}

export type UpdateArtistDto = CreateArtistDto;

export const createArtistFormSchema = (t: ReturnType<typeof useTranslations<"artist">>) =>
  z.object({
    name: z.string().min(1, t("validation.nameRequired")).max(255),
    photoFile: z.custom<FileList | undefined>((value) => value === undefined || value instanceof FileList).optional(),
  });

export type ArtistFormValues = z.infer<ReturnType<typeof createArtistFormSchema>>;

export const artistFilmographyItemSchema = z.object({
  titleId: z.string(),
  name: z.string(),
  posterUrl: z.string().nullable(),
  character: z.string().nullable(),
});

export type ArtistFilmographyItem = z.infer<typeof artistFilmographyItemSchema>;
