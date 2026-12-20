import type { artistFilmographyItemSchema, artistSchema } from "@features/artist/schemas/artist";
import type { authSessionSchema } from "@features/auth/schemas/auth";
import type { commentPageSchema, commentReactionSchema, commentSchema } from "@features/comment/schemas/comment";
import type { episodeSchema } from "@features/episodes/schemas/episode";
import type { featureFlagSnapshotSchema } from "@features/feature-flags/schemas/feature-flags";
import type { genreSchema } from "@features/genre/schemas/genre";
import type { seasonSchema } from "@features/season/schemas/season";
import type { reactionResultSchema, titleEngagementSchema } from "@features/title-engagement/schemas/title-engagement";
import type {
  cardTitleSchema,
  castCreditSchema,
  externalRatingSchema,
  syncAllRatingsResultSchema,
  titleSchema,
} from "@features/title/schemas/title";
import type { userSchema } from "@features/user/schemas/user";
import type { components } from "@shared/api/generated/api-types";
import type {
  imageUploadUrlSchema,
  multipartUploadSchema,
  nameDescriptionTranslationSchema,
  nameTranslationSchema,
  streamUrlSchema,
} from "@shared/api/response-schemas";
import type { z } from "zod";

type Dto = components["schemas"];

type Wire<T> = T extends string
  ? `${T}`
  : T extends readonly (infer Item)[]
    ? Wire<Item>[]
    : T extends object
      ? { [Key in keyof T]: Wire<T[Key]> }
      : T;

type Parses<Schema extends z.ZodType, Response extends Wire<z.input<Schema>>> = [Schema, Response];

export type ApiContract = [
  Parses<typeof artistSchema, Dto["ArtistResponseDto"]>,
  Parses<typeof artistFilmographyItemSchema, Dto["ArtistFilmographyItemDto"]>,
  Parses<typeof authSessionSchema, Dto["AuthSessionResponseDto"]>,
  Parses<typeof commentSchema, Dto["CommentResponseDto"]>,
  Parses<typeof commentPageSchema, Dto["PaginatedCommentResponseDto"]>,
  Parses<typeof commentReactionSchema, Dto["ReactionResultDto"]>,
  Parses<typeof episodeSchema, Dto["EpisodeResponseDto"]>,
  Parses<typeof featureFlagSnapshotSchema, Dto["FeatureFlagsDto"]>,
  Parses<typeof genreSchema, Dto["GenreResponseDto"]>,
  Parses<typeof seasonSchema, Dto["SeasonResponseDto"]>,
  Parses<typeof titleSchema, Dto["TitleResponseDto"]>,
  Parses<typeof cardTitleSchema, Dto["WatchlistTitleResponseDto"]>,
  Parses<typeof castCreditSchema, Dto["CastCreditResponseDto"]>,
  Parses<typeof externalRatingSchema, Dto["ExternalRatingResponseDto"]>,
  Parses<typeof syncAllRatingsResultSchema, Dto["SyncExternalRatingsResponseDto"]>,
  Parses<typeof titleEngagementSchema, Dto["TitleEngagementDto"]>,
  Parses<typeof reactionResultSchema, Dto["ReactionResultDto"]>,
  Parses<typeof userSchema, Dto["UserResponseDto"]>,
  Parses<typeof imageUploadUrlSchema, Dto["ImageUploadUrlDto"]>,
  Parses<typeof multipartUploadSchema, Dto["MultipartUploadResponseDto"]>,
  Parses<typeof nameTranslationSchema, Dto["GenreTranslationResponseDto"]>,
  Parses<typeof nameDescriptionTranslationSchema, Dto["NameDescriptionTranslationResponseDto"]>,
  Parses<typeof streamUrlSchema, Dto["UrlResponseDto"]>,
];
