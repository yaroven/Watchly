import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { ReactionResult, reactionResultSchema, ReactionType, TitleEngagement, titleEngagementSchema } from "../schemas/title-engagement";

const TitleEngagementService = {
  get: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.get(`/titles/${titleId}/engagement`));
  }),

  rate: createOperation(async (client, titleId: string, score: number): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.put(`/titles/${titleId}/rating`, { score }));
  }),

  removeRating: createOperation(async (client, titleId: string): Promise<TitleEngagement> => {
    return parseResponse(titleEngagementSchema, await client.delete(`/titles/${titleId}/rating`));
  }),

  setReaction: createOperation(async (client, titleId: string, vote: ReactionType | null): Promise<ReactionResult> => {
    const response = vote
      ? await client.put(`/reactions/titles/${titleId}`, { type: vote })
      : await client.delete(`/reactions/titles/${titleId}`);
    return parseResponse(reactionResultSchema, response);
  }),
};

export default TitleEngagementService;
