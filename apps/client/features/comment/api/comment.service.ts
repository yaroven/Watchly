import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import {
  Comment,
  commentPageSchema,
  CommentReaction,
  commentReactionSchema,
  commentSchema,
  CreateCommentDto,
  GetCommentsDto,
  ReactionType,
  type CommentPage,
} from "../schemas/comment";

const CommentService = {
  getForTitle: createOperation(
    async (client, titleId: string, { page = 1, limit = 10, sort = "newest" }: GetCommentsDto = {}): Promise<CommentPage> => {
      return parseResponse(
        commentPageSchema,
        await client.get(`/titles/${titleId}/comments`, {
          params: { page, limit, sort },
        }),
      );
    },
  ),

  getReplies: createOperation(async (client, commentId: string, { page = 1, limit = 20 }: GetCommentsDto = {}): Promise<CommentPage> => {
    return parseResponse(
      commentPageSchema,
      await client.get(`/comments/${commentId}/replies`, {
        params: { page, limit },
      }),
    );
  }),

  create: createOperation(async (client, titleId: string, payload: CreateCommentDto): Promise<Comment> => {
    return parseResponse(commentSchema, await client.post(`/titles/${titleId}/comments`, payload));
  }),

  setReaction: createOperation(async (client, commentId: string, vote: ReactionType | null): Promise<CommentReaction> => {
    const response = vote
      ? await client.put(`/reactions/comments/${commentId}`, { type: vote })
      : await client.delete(`/reactions/comments/${commentId}`);
    return parseResponse(commentReactionSchema, response);
  }),

  report: createOperation(async (client, commentId: string, reason?: string): Promise<void> => {
    await client.post(`/comments/${commentId}/report`, { reason });
  }),

  delete: createOperation(async (client, commentId: string): Promise<void> => {
    await client.delete(`/comments/${commentId}`);
  }),
};

export default CommentService;
