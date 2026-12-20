import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import { useViewer } from "@shared/lib/use-viewer";
import watchlistKeys, { type WatchlistParams } from "./watchlist.keys";
import WatchlistService, { type WatchlistPage } from "./watchlist.service";

export const watchlistRead = (params: WatchlistParams = {}): LocalizedRead<WatchlistPage> => ({
  key: ({ locale, viewerKey }) => watchlistKeys.listFor(params, viewerKey, locale),
  fetch: (locale) => WatchlistService.getAll(params, locale),
});

const useWatchlist = (params: WatchlistParams = {}, options?: LocalizedQueryOptions<WatchlistPage>) => {
  const viewer = useViewer();
  return useLocalizedQuery(watchlistRead(params), {
    ...options,
    enabled: viewer.status === "signed-in" && (options?.enabled ?? true),
  });
};

export default useWatchlist;
