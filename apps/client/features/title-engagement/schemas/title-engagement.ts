import ReactionType from "@/types/reaction-type";
import { z } from "zod";

export { ReactionType };

const engagementCountsSchema = z.object({
  averageScore: z.number().nullable(),
  ratingCount: z.number(),
  likes: z.number(),
  dislikes: z.number(),
  watchlistCount: z.number(),
});

const viewerTitleEngagementSchema = z.object({
  score: z.number().nullable(),
  reaction: z.enum(ReactionType).nullable(),
  inWatchlist: z.boolean(),
});

export const titleEngagementSchema = engagementCountsSchema.extend({ viewer: viewerTitleEngagementSchema.nullable() });

export const cardTitleEngagementSchema = engagementCountsSchema.extend({
  viewer: viewerTitleEngagementSchema.omit({ reaction: true }).nullable(),
});

export const reactionResultSchema = z.object({
  likes: z.number(),
  dislikes: z.number(),
  commentCount: z.number(),
  myReaction: z.enum(ReactionType).nullable(),
});

export type TitleEngagementCounts = z.infer<typeof engagementCountsSchema>;
export type ViewerTitleEngagement = z.infer<typeof viewerTitleEngagementSchema>;
export type TitleEngagement = z.infer<typeof titleEngagementSchema>;
export type CardTitleEngagement = z.infer<typeof cardTitleEngagementSchema>;
export type ReactionResult = z.infer<typeof reactionResultSchema>;

export interface SetTitleRatingDto {
  score: number;
}
