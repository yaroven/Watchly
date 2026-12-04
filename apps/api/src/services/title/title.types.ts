import type { Title } from "@models/title.model";
import {
  AgeRating,
  EngagementCounters,
  ExternalRatings,
  Title as PrismaTitle,
  ReactionType,
  TitleEngagement,
  TitleTranslation,
  TitleType,
} from "@prisma/client";
import { GenreWithTranslations } from "../genre/genre.types";
import { CardViewerTitleEngagementView } from "./title-engagement.types";

export interface TitleInput {
  name: string;
  description: string;
  type: TitleType;
  ageRating: AgeRating;
  country: string;
  releaseDate: Date;
  language: string;
  trailerUrl: string;
  runtime: number;
  network: string;
  director: string;
  closedCaption: boolean;
  genreIds?: string[];
}

export type TitleWithCatalogueRelations = PrismaTitle & {
  genres: GenreWithTranslations[];
  externalRatings?: ExternalRatings[];
  translations?: TitleTranslation[];
};

export type CardTitleView = Title<CardViewerTitleEngagementView>;

export interface TitleAssets {
  id: string;
  posterKey: string | null;
  seasons: { id: string; posterKey: string | null; episodes: { id: string }[] }[];
}

export type EngagementRelations = {
  engagement: TitleEngagement | null;
  counters: EngagementCounters | null;
  ratings?: { score: number }[];
  reactions?: { type: ReactionType }[];
  watchlistEntries?: { id: string }[];
};

export type TitleWithEngagement = PrismaTitle &
  EngagementRelations & {
    genres: GenreWithTranslations[];
    externalRatings: ExternalRatings[];
    translations?: TitleTranslation[];
  };
