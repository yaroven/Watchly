import { EpisodeTranslation, Episode as PrismaEpisode } from "@prisma/client";

export interface EpisodeInput {
  number: number;
  name: string;
  description: string;
  seasonId: string;
}

export type EpisodeUpdate = Omit<EpisodeInput, "seasonId">;

export type EpisodeWithTranslations = PrismaEpisode & { translations?: EpisodeTranslation[] };
