import type { CardTitle } from "@/features/title/schemas/title";
import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import { useViewer } from "@shared/lib/use-viewer";
import titleEngagementKeys from "./title-engagement.keys";
import titleEngagementService from "./title-engagement.service";

type WatchlistPage = { items: CardTitle[]; totalCount: number };

export const watchlistRead = (params: { page?: number; limit?: number } = {}): LocalizedRead<WatchlistPage> => ({
  key: ({ locale, viewerKey }) => titleEngagementKeys.watchlist(params, viewerKey, locale),
  fetch: (locale) => titleEngagementService.getWatchlist(params, locale),
});

const useWatchlist = (params: { page?: number; limit?: number } = {}, options?: LocalizedQueryOptions<WatchlistPage>) => {
  const viewer = useViewer();
  return useLocalizedQuery(watchlistRead(params), {
    ...options,
    enabled: viewer.status === "signed-in" && (options?.enabled ?? true),
  });
};

export default useWatchlist;
