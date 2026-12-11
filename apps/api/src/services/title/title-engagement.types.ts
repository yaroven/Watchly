import { ReactionType } from "@prisma/client";

export interface ViewerTitleEngagementView {
  score: number | null;
  reaction: ReactionType | null;
  inWatchlist: boolean;
}

export type CardViewerTitleEngagementView = Omit<ViewerTitleEngagementView, "reaction">;

export interface TitleEngagementView<V = ViewerTitleEngagementView> {
  averageScore: number | null;
  ratingCount: number;
  likes: number;
  dislikes: number;
  watchlistCount: number;
  commentCount: number;
  viewer: V | null;
}

export type CardTitleEngagementView = TitleEngagementView<CardViewerTitleEngagementView>;
