import { Logged } from "@decorators/logged.decorator";
import { Injectable, NotFoundException } from "@nestjs/common";
import { TitleEngagementRepository } from "@repositories/title-engagement.repository";
import { titleEngagementViewFromRelations } from "./title-engagement.mapper";
import { TitleEngagementView } from "./title-engagement.types";
import { EngagementRelations } from "./title.types";

@Injectable()
export class TitleEngagementService {
  constructor(private readonly engagement: TitleEngagementRepository) {}

  @Logged()
  async rate(titleId: string, userId: string, score: number): Promise<TitleEngagementView> {
    return this.present(await this.engagement.rate(titleId, userId, score), titleId, userId);
  }

  @Logged()
  async removeRating(titleId: string, userId: string): Promise<TitleEngagementView> {
    const { removed, rows } = await this.engagement.removeRating(titleId, userId);
    if (!removed) throw new NotFoundException("You have not rated this title");

    return this.present(rows, titleId, userId);
  }

  @Logged()
  async addToWatchlist(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.present(await this.engagement.addToWatchlist(titleId, userId), titleId, userId);
  }

  @Logged()
  async removeFromWatchlist(titleId: string, userId: string): Promise<TitleEngagementView> {
    return this.present(
      await this.engagement.removeFromWatchlist(titleId, userId),
      titleId,
      userId,
    );
  }

  @Logged()
  async getEngagement(titleId: string, viewerId: string | null): Promise<TitleEngagementView> {
    return this.present(await this.engagement.getEngagement(titleId, viewerId), titleId, viewerId);
  }

  private present(
    rows: EngagementRelations | null,
    titleId: string,
    viewerId: string | null,
  ): TitleEngagementView {
    if (!rows) throw new NotFoundException(`Title with id ${titleId} not found`);

    return titleEngagementViewFromRelations(rows, viewerId);
  }
}
