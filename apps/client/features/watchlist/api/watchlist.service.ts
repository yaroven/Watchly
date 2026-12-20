import { type TitleEngagement, titleEngagementSchema } from "@/features/title-engagement/schemas/title-engagement";
import { type CardTitle, cardTitleSchema } from "@/features/title/schemas/title";
import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { pageSchema } from "@shared/api/response-schemas";
import { type ContentLocale, inLocale } from "@shared/lib/content-locale";
import type { WatchlistParams } from "./watchlist.keys";

const watchlistPageSchema = pageSchema(cardTitleSchema);

export interface WatchlistPage {
  items: CardTitle[];
  totalCount: number;
}

const WatchlistService = {
  getAll: createOperation(async (client, params: WatchlistParams = {}, locale: ContentLocale): Promise<WatchlistPage> => {
    return parseResponse(watchlistPageSchema, await client.get("/watchlist", { params, ...inLocale(locale) }));
  }),

  add: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.post(`/watchlist/${titleId}`));
  }),

  remove: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.delete(`/watchlist/${titleId}`));
  }),
};

export default WatchlistService;
