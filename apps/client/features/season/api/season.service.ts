import { CreateSeasonDto, Season, SeasonTranslation, SeasonTranslationInput, UpdateSeasonDto } from "@/features/season/schemas/season";
import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { type ContentLocale, inLocale, type TranslationLocale } from "@shared/lib/content-locale";

const prefix = "seasons";

interface ApiSeason extends Omit<Season, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

const mapSeason = (season: ApiSeason): Season => ({
  ...season,
  createdAt: parseApiDate(season.createdAt),
  updatedAt: parseApiDate(season.updatedAt),
});

const SeasonService = {
  getAll: createOperation(async (client, titleId: string, locale: ContentLocale): Promise<Season[]> => {
    const { data } = await client.get<ApiSeason[]>(`/${prefix}`, {
      params: { filter: [`titleId:eq:${titleId}`] },
      paramsSerializer: { indexes: null },
      ...inLocale(locale),
    });
    return data.map(mapSeason);
  }),

  getById: createOperation(async (client, id: string, locale: ContentLocale): Promise<Season> => {
    const { data } = await client.get<ApiSeason>(`/${prefix}/${id}`, inLocale(locale));

    return mapSeason(data);
  }),
  create: createOperation(async (client, seasonData: CreateSeasonDto): Promise<Season> => {
    const { data } = await client.post<ApiSeason>(`/${prefix}`, seasonData);
    return mapSeason(data);
  }),

  update: createOperation(async (client, id: string, seasonData: UpdateSeasonDto): Promise<Season> => {
    const { data } = await client.patch<ApiSeason>(`/${prefix}/${id}`, seasonData);
    return mapSeason(data);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getPosterUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    const { data } = await client.post<{ uploadUrl: string; rawKey: string }>(`/${prefix}/${id}/poster/upload-url`, { contentType });
    return data;
  }),

  completePosterUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/poster/upload-url/complete`, { rawKey });
  }),

  getTranslations: createOperation(async (client, id: string): Promise<SeasonTranslation[]> => {
    const { data } = await client.get<SeasonTranslation[]>(`/${prefix}/${id}/translations`);
    return data;
  }),

  saveTranslation: createOperation(
    async (client, id: string, locale: TranslationLocale, translation: SeasonTranslationInput): Promise<SeasonTranslation> => {
      const { data } = await client.put<SeasonTranslation>(`/${prefix}/${id}/translations/${locale}`, translation);
      return data;
    },
  ),

  deleteTranslation: createOperation(async (client, id: string, locale: TranslationLocale): Promise<void> => {
    await client.delete(`/${prefix}/${id}/translations/${locale}`);
  }),
};

export default SeasonService;
