import {
  CreateSeasonDto,
  Season,
  seasonSchema,
  SeasonTranslation,
  SeasonTranslationInput,
  UpdateSeasonDto,
} from "@/features/season/schemas/season";
import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { imageUploadUrlSchema, nameDescriptionTranslationSchema } from "@shared/api/response-schemas";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";

const prefix = "seasons";

const SeasonService = {
  getAll: createOperation(async (client, titleId: string, locale: ContentLocale): Promise<Season[]> => {
    return parseResponse(
      seasonSchema.array(),
      await client.get(`/${prefix}`, {
        params: { filter: [`titleId:eq:${titleId}`] },
        paramsSerializer: { indexes: null },
        ...inLocale(locale),
      }),
    );
  }),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Season> => {
    return parseResponse(seasonSchema, await client.get(`/${prefix}/${id}`, inLocale(locale)));
  }),
  create: createOperation(async (client, seasonData: CreateSeasonDto): Promise<Season> => {
    return parseResponse(seasonSchema, await client.post(`/${prefix}`, seasonData));
  }),

  update: createOperation(async (client, id: string, seasonData: UpdateSeasonDto): Promise<Season> => {
    return parseResponse(seasonSchema, await client.patch(`/${prefix}/${id}`, seasonData));
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getPosterUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    return parseResponse(imageUploadUrlSchema, await client.post(`/${prefix}/${id}/poster/upload-url`, { contentType }));
  }),

  completePosterUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/poster/upload-url/complete`, { rawKey });
  }),

  getTranslations: createOperation(async (client, id: string): Promise<SeasonTranslation[]> => {
    return parseResponse(nameDescriptionTranslationSchema.array(), await client.get(`/${prefix}/${id}/translations`));
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: SeasonTranslationInput): Promise<SeasonTranslation> => {
      return parseResponse(nameDescriptionTranslationSchema, await client.put(`/${prefix}/${id}/translations/${locale}`, translation));
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default SeasonService;
