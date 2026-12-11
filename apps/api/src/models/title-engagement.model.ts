import type {
  CardTitleEngagementView,
  TitleEngagementView,
  ViewerTitleEngagementView,
} from "@services/title/title-engagement.types";
import type { EngagementRelations } from "@services/title/title.types";
import { EngagementCounters } from "./engagement-counters.model";

const roundedScore = (average: number | null | undefined): number | null =>
  average === null || average === undefined ? null : Math.round(average * 10) / 10;

export class TitleEngagement implements TitleEngagementView {
  readonly averageScore: number | null;
  readonly ratingCount: number;
  readonly likes: number;
  readonly dislikes: number;
  readonly watchlistCount: number;
  readonly commentCount: number;
  readonly viewer: ViewerTitleEngagementView | null;

  constructor(rows: Partial<EngagementRelations>, viewerId: string | null) {
    const counters = new EngagementCounters(rows.counters);

    this.averageScore = roundedScore(rows.engagement?.avgScore);
    this.ratingCount = rows.engagement?.ratingCount ?? 0;
    this.likes = counters.likes;
    this.dislikes = counters.dislikes;
    this.watchlistCount = rows.engagement?.watchlistCount ?? 0;
    this.commentCount = counters.commentCount;
    this.viewer = viewerId
      ? {
          score: rows.ratings?.[0]?.score ?? null,
          reaction: rows.reactions?.[0]?.type ?? null,
          inWatchlist: (rows.watchlistEntries?.length ?? 0) > 0,
        }
      : null;
  }

  static withoutVote(view: TitleEngagementView): CardTitleEngagementView {
    return {
      ...view,
      viewer: view.viewer && { score: view.viewer.score, inWatchlist: view.viewer.inWatchlist },
    };
  }
}
