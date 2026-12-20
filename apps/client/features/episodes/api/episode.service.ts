import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { multipartUploadSchema, nameDescriptionTranslationSchema, streamUrlSchema } from "@shared/api/response-schemas";
import { StartMultipartUpload } from "@shared/api/upload/upload-media";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import {
  CreateEpisodeDto,
  Episode,
  episodeSchema,
  EpisodeTranslation,
  EpisodeTranslationInput,
  UpdateEpisodeDto,
} from "../schemas/episode";

const prefix = "episodes";

const EpisodeService = {
  getAll: createOperation(async (client, seasonId: string, locale: ContentLocale): Promise<Episode[]> => {
    return parseResponse(
      episodeSchema.array(),
      await client.get(`/${prefix}`, {
        params: { filter: [`seasonId:eq:${seasonId}`] },
        paramsSerializer: { indexes: null },
        ...inLocale(locale),
      }),
    );
  }),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Episode> => {
    return parseResponse(episodeSchema, await client.get(`/${prefix}/${id}`, inLocale(locale)));
  }),

  getStreamUrl: createOperation(async (client, id: string): Promise<string> => {
    return parseResponse(streamUrlSchema, await client.get(`/${prefix}/${id}/video`)).url;
  }),
  create: createOperation(async (client, episodeData: Omit<CreateEpisodeDto, "videoFile">): Promise<Episode> => {
    return parseResponse(episodeSchema, await client.post(`/${prefix}`, episodeData));
  }),

  update: createOperation(async (client, id: string, episodeData: UpdateEpisodeDto): Promise<Episode> => {
    return parseResponse(episodeSchema, await client.patch(`/${prefix}/${id}`, episodeData));
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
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

  getTranslations: createOperation(async (client, id: string): Promise<EpisodeTranslation[]> => {
    return parseResponse(nameDescriptionTranslationSchema.array(), await client.get(`/${prefix}/${id}/translations`));
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: EpisodeTranslationInput): Promise<EpisodeTranslation> => {
      return parseResponse(nameDescriptionTranslationSchema, await client.put(`/${prefix}/${id}/translations/${locale}`, translation));
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default EpisodeService;
