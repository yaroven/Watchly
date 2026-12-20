import type { CardTitle } from "@/features/title/schemas/title";
import { cardTitleSchema } from "@/features/title/schemas/title";
import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { pageSchema } from "@shared/api/response-schemas";
import { type ContentLocale, inLocale } from "@shared/lib/content-locale";
import { ReactionResult, reactionResultSchema, ReactionType, TitleEngagement, titleEngagementSchema } from "../schemas/title-engagement";

const cardTitlePageSchema = pageSchema(cardTitleSchema);

const TitleEngagementService = {
  get: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.get(`/titles/${titleId}/engagement`));
  }),

  rate: createOperation(async (client, titleId: string, score: number): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.put(`/titles/${titleId}/rating`, { score }));
  }),

  removeRating: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.delete(`/titles/${titleId}/rating`));
  }),

  setReaction: createOperation(async (client, titleId: string, vote: ReactionType | null): Promise<ReactionResult> => {
    const response = vote
      ? await client.put(`/reactions/titles/${titleId}`, { type: vote })
      : await client.delete(`/reactions/titles/${titleId}`);
    return parseResponse(reactionResultSchema, response);
  }),

  addToWatchlist: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.post(`/watchlist/${titleId}`));
  }),

  removeFromWatchlist: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.delete(`/watchlist/${titleId}`));
  }),

  getWatchlist: createOperation(
    async (
      client,
      params: { page?: number; limit?: number } = {},
      locale: ContentLocale,
    ): Promise<{ items: CardTitle[]; totalCount: number }> => {
      return parseResponse(
        cardTitlePageSchema,
        await client.get("/watchlist", {
          params,
          ...inLocale(locale),
        }),
      );
    },
  ),
};

export default TitleEngagementService;
