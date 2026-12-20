import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import {
  imageUploadUrlSchema,
  multipartUploadSchema,
  nameDescriptionTranslationSchema,
  pageSchema,
  streamUrlSchema,
} from "@shared/api/response-schemas";
import { StartMultipartUpload } from "@shared/api/upload/upload-media";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import {
  CastCredit,
  CastCreditInput,
  castCreditSchema,
  CreateTitleDto,
  ExternalRating,
  externalRatingSchema,
  GetAllTitlesDto,
  type SyncAllRatingsResult,
  syncAllRatingsResultSchema,
  Title,
  titleSchema,
  TitleTranslation,
  TitleTranslationInput,
  UpdateTitleDto,
} from "../schemas/title";

const prefix = "titles";

type TitleCreatePayload = CreateTitleDto;
type TitleUpdatePayload = UpdateTitleDto;

const titlePageSchema = pageSchema(titleSchema);

const TitleService = {
  createTitle: createOperation(async (client, titleData: TitleCreatePayload): Promise<Title> => {
    return parseResponse(titleSchema, await client.post(`/${prefix}`, titleData));
  }),

  getAll: createOperation(
    async (
      client,
      { searchString = "", page = 1, limit = 10, type, transcodingStatus, director, network, genreId }: GetAllTitlesDto = {},
      locale: ContentLocale,
    ): Promise<{
      items: Title[];
      totalCount: number;
    }> => {
      const filter: string[] = [];
      if (searchString) filter.push(`name:like:${searchString}`);
      if (type) filter.push(`type:eq:${type}`);
      if (transcodingStatus) filter.push(`transcodingStatus:eq:${transcodingStatus}`);
      if (director) filter.push(`director:like:${director}`);
      if (network) filter.push(`network:like:${network}`);
      if (genreId) filter.push(`genres:eq:${genreId}`);

      return parseResponse(
        titlePageSchema,
        await client.get(`/${prefix}`, {
          params: { page, limit, filter: filter.length ? filter : undefined },
          paramsSerializer: { indexes: null },
          ...inLocale(locale),
        }),
      );
    },
  ),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Title> => {
    return parseResponse(titleSchema, await client.get(`/${prefix}/${id}`, inLocale(locale)));
  }),

  getStreamUrl: createOperation(async (client, id: string): Promise<string> => {
    return parseResponse(streamUrlSchema, await client.get(`/${prefix}/${id}/video`)).url;
  }),

  startUpload: createOperation(async (client, id: string, fileSize: number): Promise<StartMultipartUpload> => {
    return parseResponse(multipartUploadSchema, await client.post(`/${prefix}/${id}/upload-url`, { fileSize }));
  }),

  completeUpload: createOperation(
    async (client, id: string, uploadId: string, parts: { partNumber: number; eTag: string }[]): Promise<void> => {
      await client.post(`/${prefix}/${id}/upload-url/complete`, { uploadId, parts });
    },
  ),

  abortUpload: createOperation(async (client, id: string, uploadId: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}/upload-url/${uploadId}`);
  }),

  getPosterUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    return parseResponse(imageUploadUrlSchema, await client.post(`/${prefix}/${id}/poster/upload-url`, { contentType }));
  }),

  completePosterUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/poster/upload-url/complete`, { rawKey });
  }),

  update: createOperation(async (client, id: string, titleData: TitleUpdatePayload): Promise<Title> => {
    return parseResponse(titleSchema, await client.patch(`/${prefix}/${id}`, titleData));
  }),

  transcode: createOperation(async (client, id: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/transcode`);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  syncRatings: createOperation(async (client, id: string): Promise<ExternalRating[]> => {
    return parseResponse(externalRatingSchema.array(), await client.post(`/external-ratings/titles/${id}/sync`));
  }),

  syncAllRatings: createOperation(async (client): Promise<SyncAllRatingsResult> => {
    return parseResponse(syncAllRatingsResultSchema, await client.post(`/external-ratings/sync`));
  }),

  getCast: createOperation(async (client, id: string, locale: ContentLocale): Promise<CastCredit[]> => {
    return parseResponse(castCreditSchema.array(), await client.get(`/${prefix}/${id}/cast`, inLocale(locale)));
  }),

  setCast: createOperation(async (client, id: string, credits: CastCreditInput[]): Promise<CastCredit[]> => {
    return parseResponse(castCreditSchema.array(), await client.put(`/${prefix}/${id}/cast`, { credits }));
  }),

  getTranslations: createOperation(async (client, id: string): Promise<TitleTranslation[]> => {
    return parseResponse(nameDescriptionTranslationSchema.array(), await client.get(`/${prefix}/${id}/translations`));
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: TitleTranslationInput): Promise<TitleTranslation> => {
      return parseResponse(nameDescriptionTranslationSchema, await client.put(`/${prefix}/${id}/translations/${locale}`, translation));
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default TitleService;
