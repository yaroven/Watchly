export interface EpisodeVideoOwner {
  id: string;
  seasonId: string;
  titleId: string;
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

export interface VideoTranscodingProgressView {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  progressPercentage: number;
  titleId: string | null;
  episodeId: string | null;
}
