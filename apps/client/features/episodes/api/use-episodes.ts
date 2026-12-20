import { type LocalizedQueryOptions, type LocalizedRead, useLocalizedQuery } from "@shared/api/localized-query";
import type { Episode } from "../schemas/episode";
import { episodeKeys } from "./episode.keys";
import EpisodeService from "./episode.service";

export const episodeListRead = (seasonId: string): LocalizedRead<Episode[]> => ({
  key: ({ locale }) => episodeKeys.listFor(seasonId, locale),
  fetch: (locale) => EpisodeService.getAll(seasonId, locale),
});

const useEpisodes = (seasonId: string, options?: LocalizedQueryOptions<Episode[]>) => useLocalizedQuery(episodeListRead(seasonId), options);

export default useEpisodes;
