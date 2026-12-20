import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { StartMultipartUpload } from "@shared/api/upload/upload-media";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import { CreateEpisodeDto, Episode, EpisodeTranslation, EpisodeTranslationInput, UpdateEpisodeDto } from "../schemas/episode";

const prefix = "episodes";

interface ApiEpisode extends Omit<Episode, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

const mapEpisode = (episode: ApiEpisode): Episode => ({
  ...episode,
  createdAt: parseApiDate(episode.createdAt),
  updatedAt: parseApiDate(episode.updatedAt),
});

const EpisodeService = {
  getAll: createOperation(async (client, seasonId: string, locale: ContentLocale): Promise<Episode[]> => {
    const { data } = await client.get<ApiEpisode[]>(`/${prefix}`, {
      params: { filter: [`seasonId:eq:${seasonId}`] },
      paramsSerializer: { indexes: null },
      ...inLocale(locale),
    });
    return data.map(mapEpisode);
  }),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Episode> => {
    const { data } = await client.get<ApiEpisode>(`/${prefix}/${id}`, inLocale(locale));
    return mapEpisode(data);
  }),

  getStreamUrl: createOperation(async (client, id: string): Promise<string> => {
    const { data } = await client.get<{ url: string }>(`/${prefix}/${id}/video`);
    return data.url;
  }),
  create: createOperation(async (client, episodeData: Omit<CreateEpisodeDto, "videoFile">): Promise<Episode> => {
    const { data } = await client.post<ApiEpisode>(`/${prefix}`, episodeData);
    return mapEpisode(data);
  }),

  update: createOperation(async (client, id: string, episodeData: UpdateEpisodeDto): Promise<Episode> => {
    const { data } = await client.patch<ApiEpisode>(`/${prefix}/${id}`, episodeData);
    return mapEpisode(data);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  startUpload: createOperation(async (client, id: string, fileSize: number): Promise<StartMultipartUpload> => {
    const { data } = await client.post<StartMultipartUpload>(`/${prefix}/${id}/upload-url`, { fileSize });
    return data;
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
    const { data } = await client.get<EpisodeTranslation[]>(`/${prefix}/${id}/translations`);
    return data;
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: EpisodeTranslationInput): Promise<EpisodeTranslation> => {
      const { data } = await client.put<EpisodeTranslation>(`/${prefix}/${id}/translations/${locale}`, translation);
      return data;
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default EpisodeService;
