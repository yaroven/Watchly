const STREAM_URL_REUSE_MS = 50 * 60 * 1000;

export const streamUrlQueryOptions = {
  staleTime: STREAM_URL_REUSE_MS,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;
