import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Episode } from "../schemas/episode";
import { episodeKeys } from "./episode.keys";
import EpisodeService from "./episode.service";

export const episodeRead = (id: string): LocalizedRead<Episode> => ({
  key: ({ locale }) => episodeKeys.detailFor(id, locale),
  fetch: (locale) => EpisodeService.getById(id, locale),
});

const useEpisode = (id: string, options?: LocalizedQueryOptions<Episode>) => useLocalizedQuery(episodeRead(id), options);

export default useEpisode;
