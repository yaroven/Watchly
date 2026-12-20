import type { ContentLocale } from "@shared/lib/content-locale";
import type { ViewerKey } from "@shared/lib/use-viewer";

export interface WatchlistParams {
  page?: number;
  limit?: number;
}

const watchlistKeys = {
  all: () => ["watchlist"] as const,
  listsPrefix: () => [...watchlistKeys.all(), "list"] as const,
  listFor: (params: WatchlistParams, viewerKey: ViewerKey, locale: ContentLocale) =>
    [...watchlistKeys.listsPrefix(), params, { viewerKey, locale }] as const,
};

export default watchlistKeys;
