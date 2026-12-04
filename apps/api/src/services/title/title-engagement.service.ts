import { Injectable, NotFoundException } from "@nestjs/common";
import { Logged } from "../../decorators/logged.decorator";
import { TitleEngagementRepository } from "../../repositories/title-engagement.repository";
import { TitleEngagementView } from "./title-engagement.types";

@Injectable()
export class TitleEngagementService {
  constructor(private readonly engagement: TitleEngagementRepository) {}

  @Logged()
  async rate(titleId: string, userId: string, score: number): Promise<TitleEngagementView> {
    return this.engagement.rate(titleId, userId, score);
  }

  @Logged()
  async removeRating(titleId: string, userId: string): Promise<TitleEngagementView> {
    const view = await this.engagement.removeRating(titleId, userId);
    if (!view) throw new NotFoundException("You have not rated this title");

    return view;
  }

  @Logged()
  async addToWatchlist(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.engagement.addToWatchlist(titleId, userId);
  }

  @Logged()
  async removeFromWatchlist(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.engagement.removeFromWatchlist(titleId, userId);
  }

  @Logged()
  async getEngagement(titleId: string, viewerId: string | null): Promise<TitleEngagementView> {
    return this.engagement.getEngagement(titleId, viewerId);
  }
}
