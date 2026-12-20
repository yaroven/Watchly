import { cardTitleEngagementSchema, titleEngagementSchema } from "@/features/title-engagement/schemas/title-engagement";
import TranscodingStatus from "@/types/transcoding-status";
import { apiDateSchema, contentLocaleSchema, translationLocaleSchema } from "@shared/api/response-schemas";
import type { ContentTranslation, TranslationLocale } from "@shared/lib/content-locale";
import { z } from "zod";

export enum TitleType {
  MOVIE = "MOVIE",
  SERIES = "SERIES",
}

export enum AgeRating {
  AGE_0 = "AGE_0",
  AGE_12 = "AGE_12",
  AGE_16 = "AGE_16",
  AGE_18 = "AGE_18",
}

export enum ExternalRatingSource {
  IMDB = "IMDB",
  ROTTEN_TOMATOES = "ROTTEN_TOMATOES",
  METACRITIC = "METACRITIC",
}

export const externalRatingSchema = z.object({
  source: z.enum(ExternalRatingSource),
  rating: z.number(),
  votesCount: z.number().nullable(),
});

export type ExternalRating = z.infer<typeof externalRatingSchema>;

const titleGenreSchema = z.object({ id: z.string(), name: z.string(), content: contentLocaleSchema });

export type TitleGenre = z.infer<typeof titleGenreSchema>;

const castCreditArtistSchema = z.object({ id: z.string(), name: z.string(), photoUrl: z.string().nullable() });

export type CastCreditArtist = z.infer<typeof castCreditArtistSchema>;

export type CharacterTranslations = Partial<Record<TranslationLocale, string>>;

export const castCreditSchema = z.object({
  id: z.string(),
  character: z.string().nullable(),
  characterTranslations: z.partialRecord(translationLocaleSchema, z.string()),
  order: z.number(),
  artist: castCreditArtistSchema,
  content: contentLocaleSchema,
});

export type CastCredit = z.infer<typeof castCreditSchema>;

export interface CastCreditInput {
  artistId: string;
  character?: string;
  characterTranslations?: CharacterTranslations;
  order?: number;
}

export const titleSchema = z.object({
  id: z.string(),
  createdAt: apiDateSchema,
  updatedAt: apiDateSchema,
  name: z.string(),
  description: z.string(),
  type: z.enum(TitleType),
  posterUrl: z.string().nullable(),
  ageRating: z.enum(AgeRating),
  country: z.string(),
  releaseDate: z.string(),
  language: z.string(),
  trailerUrl: z.string(),
  runtime: z.number(),
  network: z.string(),
  director: z.string(),
  closedCaption: z.boolean(),
  transcodingStatus: z.enum(TranscodingStatus),
  externalRatings: z.array(externalRatingSchema),
  genres: z.array(titleGenreSchema),
  engagement: titleEngagementSchema,
  content: contentLocaleSchema,
});

export type Title = z.infer<typeof titleSchema>;

export const cardTitleSchema = titleSchema.extend({ engagement: cardTitleEngagementSchema });

export type CardTitle = z.infer<typeof cardTitleSchema>;

export const syncAllRatingsResultSchema = z.object({ total: z.number(), synced: z.number() });

export type SyncAllRatingsResult = z.infer<typeof syncAllRatingsResultSchema>;

export interface GetAllTitlesDto {
  searchString?: string;
  page?: number;
  limit?: number;
  type?: TitleType;
  transcodingStatus?: TranscodingStatus;
  director?: string;
  network?: string;
  genreId?: string;
}

export const TITLE_CONTENT_LIMITS = { name: 255, description: 2000, trailerUrl: 2048 } as const;

const PosterFileSchema = z.custom<FileList | undefined>((value) => value === undefined || value instanceof FileList).optional();

type SchemaTranslator = (key: string) => string;

export const createBaseTitleSchema = (t: SchemaTranslator) =>
  z.object({
    name: z.string().trim().min(1, t("nameRequired")).max(TITLE_CONTENT_LIMITS.name, t("nameTooLong")),
    description: z.string().max(TITLE_CONTENT_LIMITS.description, t("descriptionTooLong")),
    type: z.enum(TitleType),
    ageRating: z.enum(AgeRating, { error: t("ageRatingRequired") }),
    country: z.string().min(1, t("countryRequired")).max(100),
    releaseDate: z.iso.date({ error: t("releaseDateRequired") }),
    language: z.string().min(1, t("languageRequired")).max(100),
    trailerUrl: z.url({ error: t("trailerUrlInvalid") }).max(TITLE_CONTENT_LIMITS.trailerUrl, t("trailerUrlInvalid")),
    runtime: z.number(t("runtimeRequired")).int(t("runtimeWhole")).min(0, t("runtimeMin")),
    network: z.string().min(1, t("networkRequired")).max(100),
    director: z.string().min(1, t("directorRequired")).max(255),
    closedCaption: z.boolean(),
    genreIds: z.array(z.string()),
  });

export const createCreateTitleSchema = (t: SchemaTranslator) =>
  createBaseTitleSchema(t)
    .extend({
      videoFile: z.custom<FileList>().optional(),
      posterFile: PosterFileSchema,
    })
    .refine(
      (data) => {
        if (!data.posterFile?.[0]) {
          return true;
        }

        return data.posterFile[0].type.startsWith("image/");
      },
      {
        message: t("posterImageOnly"),
        path: ["posterFile"],
      },
    )
    .refine(
      (data) => {
        if (data.type === TitleType.MOVIE) {
          return data.videoFile && data.videoFile.length > 0;
        }
        return true;
      },
      {
        message: t("videoRequiredForMovies"),
        path: ["videoFile"],
      },
    )
    .refine(
      (data) => {
        if (data.videoFile && data.videoFile.length > 0) {
          return data.videoFile[0].type.startsWith("video/");
        }
        return true;
      },
      {
        message: t("videoOnly"),
        path: ["videoFile"],
      },
    );

export const createUpdateTitleSchema = (t: SchemaTranslator) =>
  createBaseTitleSchema(t)
    .extend({
      videoFile: z.custom<FileList>().optional(),
      posterFile: PosterFileSchema,
    })
    .refine((data) => !data.posterFile?.[0] || data.posterFile[0].type.startsWith("image/"), {
      message: t("posterImageOnly"),
      path: ["posterFile"],
    });

export type TitleFormValues = z.infer<ReturnType<typeof createCreateTitleSchema>>;

export interface CreateTitleDto {
  name: string;
  description: string;
  type: TitleType;
  ageRating: AgeRating;
  country: string;
  releaseDate: string;
  language: string;
  trailerUrl: string;
  runtime: number;
  network: string;
  director: string;
  closedCaption: boolean;
  genreIds?: string[];
}

export interface UpdateTitleDto {
  name: string;
  description: string;
  type: TitleType;
  ageRating: AgeRating;
  country: string;
  releaseDate: string;
  language: string;
  trailerUrl: string;
  runtime: number;
  network: string;
  director: string;
  closedCaption: boolean;
  genreIds?: string[];
}

export interface TitleTranslationInput {
  name: string;
  description: string;
}

export type TitleTranslation = ContentTranslation<TitleTranslationInput>;

export const TITLE_TRANSLATION_LIMITS = { name: TITLE_CONTENT_LIMITS.name, description: TITLE_CONTENT_LIMITS.description } as const;
