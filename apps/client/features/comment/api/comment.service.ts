import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { Comment, CommentReaction, CreateCommentDto, GetCommentsDto, ReactionType } from "../schemas/comment";

export interface CommentPage {
  items: Comment[];
  totalCount: number;
}

interface ApiComment extends Omit<Comment, "createdAt" | "replies"> {
  createdAt: string;
  replies?: ApiComment[];
}

const mapComment = (comment: ApiComment): Comment => ({
  ...comment,
  createdAt: parseApiDate(comment.createdAt),
  replies: (comment.replies ?? []).map(mapComment),
});

const CommentService = {
  getForTitle: createOperation(
    async (client, titleId: string, { page = 1, limit = 10, sort = "newest" }: GetCommentsDto = {}): Promise<CommentPage> => {
      const { data } = await client.get<{ items: ApiComment[]; totalCount: number }>(`/titles/${titleId}/comments`, {
        params: { page, limit, sort },
      });
      return { ...data, items: data.items.map(mapComment) };
    },
  ),

  getReplies: createOperation(async (client, commentId: string, { page = 1, limit = 20 }: GetCommentsDto = {}): Promise<CommentPage> => {
    const { data } = await client.get<{ items: ApiComment[]; totalCount: number }>(`/comments/${commentId}/replies`, {
      params: { page, limit },
    });
    return { ...data, items: data.items.map(mapComment) };
  }),

  create: createOperation(async (client, titleId: string, payload: CreateCommentDto): Promise<Comment> => {
    const { data } = await client.post<ApiComment>(`/titles/${titleId}/comments`, payload);
    return mapComment(data);
  }),

  setReaction: createOperation(async (client, commentId: string, vote: ReactionType | null): Promise<CommentReaction> => {
    const { data } = vote
      ? await client.put<CommentReaction>(`/reactions/comments/${commentId}`, { type: vote })
      : await client.delete<CommentReaction>(`/reactions/comments/${commentId}`);
    return data;
  }),

  report: createOperation(async (client, commentId: string, reason?: string): Promise<void> => {
    await client.post(`/comments/${commentId}/report`, { reason });
  }),

  delete: createOperation(async (client, commentId: string): Promise<void> => {
    await client.delete(`/comments/${commentId}`);
  }),
};

export default CommentService;
