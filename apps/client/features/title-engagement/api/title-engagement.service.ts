import { type ApiOf, mapTitle } from "@/features/title/api/title.service";
import type { CardTitle } from "@/features/title/schemas/title";
import { createOperation } from "@shared/api/client";
import { type ContentLocale, inLocale } from "@shared/lib/content-locale";
import { ReactionResult, ReactionType, TitleEngagement } from "../schemas/title-engagement";

const TitleEngagementService = {
  get: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    const { data } = await client.get<TitleEngagement>(`/titles/${titleId}/engagement`);
    return data;
  }),

  rate: createOperation(async (client, titleId: string, score: number): Promise<TitleEngagement> => {
    const { data } = await client.put<TitleEngagement>(`/titles/${titleId}/rating`, { score });
    return data;
  }),

  removeRating: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    const { data } = await client.delete<TitleEngagement>(`/titles/${titleId}/rating`);
    return data;
  }),

  setReaction: createOperation(async (client, titleId: string, vote: ReactionType | null): Promise<ReactionResult> => {
    const { data } = vote
      ? await client.put<ReactionResult>(`/reactions/titles/${titleId}`, { type: vote })
      : await client.delete<ReactionResult>(`/reactions/titles/${titleId}`);
    return data;
  }),

  addToWatchlist: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    const { data } = await client.post<TitleEngagement>(`/watchlist/${titleId}`);
    return data;
  }),

  removeFromWatchlist: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    const { data } = await client.delete<TitleEngagement>(`/watchlist/${titleId}`);
    return data;
  }),

  getWatchlist: createOperation(
    async (
      client,
      params: { page?: number; limit?: number } = {},
      locale: ContentLocale,
    ): Promise<{ items: CardTitle[]; totalCount: number }> => {
      const { data } = await client.get<{ items: ApiOf<CardTitle>[]; totalCount: number }>("/watchlist", {
        params,
        ...inLocale(locale),
      });
      return { items: data.items.map((item) => mapTitle<CardTitle>(item)), totalCount: data.totalCount };
    },
  ),
};

export default TitleEngagementService;
