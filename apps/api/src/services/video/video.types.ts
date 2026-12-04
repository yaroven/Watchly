export interface EpisodeVideoOwner {
  id: string;
  seasonId: string;
  season: { titleId: string };
}

export interface SeasonVideoOwner {
  id: string;
  titleId: string;
  episodes: { id: string }[];
}

export interface TitleVideoOwner {
  id: string;
  seasons: { episodes: { id: string }[] }[];
}
