import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { StartMultipartUpload } from "@shared/api/upload/upload-media";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";
import {
  CardTitle,
  CastCredit,
  CastCreditInput,
  CreateTitleDto,
  ExternalRating,
  GetAllTitlesDto,
  Title,
  TitleTranslation,
  TitleTranslationInput,
  UpdateTitleDto,
} from "../schemas/title";

const prefix = "titles";

export type ApiOf<T extends CardTitle> = Omit<T, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

export type ApiTitle = ApiOf<Title>;

export const mapTitle = <T extends CardTitle = Title>(title: ApiOf<T>): T =>
  ({
    ...title,
    createdAt: parseApiDate(title.createdAt),
    updatedAt: parseApiDate(title.updatedAt),
  }) as T;

type TitleCreatePayload = CreateTitleDto;
type TitleUpdatePayload = UpdateTitleDto;

export interface SyncAllRatingsResult {
  total: number;
  synced: number;
}

const TitleService = {
  createTitle: createOperation(async (client, titleData: TitleCreatePayload): Promise<Title> => {
    const { data } = await client.post<ApiTitle>(`/${prefix}`, titleData);
    return mapTitle(data);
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

      const { data } = await client.get<{ items: ApiTitle[]; totalCount: number }>(`/${prefix}`, {
        params: { page, limit, filter: filter.length ? filter : undefined },
        paramsSerializer: { indexes: null },
        ...inLocale(locale),
      });
      return {
        ...data,
        items: data.items.map(mapTitle),
      };
    },
  ),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Title> => {
    const { data } = await client.get<ApiTitle>(`/${prefix}/${id}`, inLocale(locale));
    return mapTitle(data);
  }),

  getStreamUrl: createOperation(async (client, id: string): Promise<string> => {
    const { data } = await client.get<{ url: string }>(`/${prefix}/${id}/video`);
    return data.url;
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

  getPosterUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    const { data } = await client.post<{ uploadUrl: string; rawKey: string }>(`/${prefix}/${id}/poster/upload-url`, { contentType });
    return data;
  }),

  completePosterUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/poster/upload-url/complete`, { rawKey });
  }),

  update: createOperation(async (client, id: string, titleData: TitleUpdatePayload): Promise<Title> => {
    const { data } = await client.patch<ApiTitle>(`/${prefix}/${id}`, titleData);
    return mapTitle(data);
  }),

  transcode: createOperation(async (client, id: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/transcode`);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  syncRatings: createOperation(async (client, id: string): Promise<ExternalRating[]> => {
    const { data } = await client.post<ExternalRating[]>(`/external-ratings/titles/${id}/sync`);
    return data;
  }),

  syncAllRatings: createOperation(async (client): Promise<SyncAllRatingsResult> => {
    const { data } = await client.post<SyncAllRatingsResult>(`/external-ratings/sync`);
    return data;
  }),

  getCast: createOperation(async (client, id: string, locale: ContentLocale): Promise<CastCredit[]> => {
    const { data } = await client.get<CastCredit[]>(`/${prefix}/${id}/cast`, inLocale(locale));
    return data;
  }),

  setCast: createOperation(async (client, id: string, credits: CastCreditInput[]): Promise<CastCredit[]> => {
    const { data } = await client.put<CastCredit[]>(`/${prefix}/${id}/cast`, { credits });
    return data;
  }),

  getTranslations: createOperation(async (client, id: string): Promise<TitleTranslation[]> => {
    const { data } = await client.get<TitleTranslation[]>(`/${prefix}/${id}/translations`);
    return data;
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: TitleTranslationInput): Promise<TitleTranslation> => {
      const { data } = await client.put<TitleTranslation>(`/${prefix}/${id}/translations/${locale}`, translation);
      return data;
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default TitleService;
