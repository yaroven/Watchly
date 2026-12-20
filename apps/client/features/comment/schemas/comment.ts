import ReactionType from "@/types/reaction-type";
import { apiDateSchema, pageSchema } from "@shared/api/response-schemas";
import { z } from "zod";

export { ReactionType };

export const COMMENT_SORT_MODES = ["newest", "oldest", "hottest"] as const;
export type CommentSortMode = (typeof COMMENT_SORT_MODES)[number];

const commentAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  score: z.number().nullable(),
});

export type CommentAuthor = z.infer<typeof commentAuthorSchema>;

export const commentSchema = z.object({
  id: z.string(),
  author: commentAuthorSchema,
  text: z.string(),
  hasSpoiler: z.boolean(),
  createdAt: apiDateSchema,
  likes: z.number(),
  dislikes: z.number(),
  myReaction: z.enum(ReactionType).nullable(),
  get replies() {
    return z.array(commentSchema);
  },
  replyCount: z.number(),
});

export type Comment = z.infer<typeof commentSchema>;

export const commentPageSchema = pageSchema(commentSchema);

export type CommentPage = z.infer<typeof commentPageSchema>;

export interface GetCommentsDto {
  page?: number;
  limit?: number;
  sort?: CommentSortMode;
}

export interface CreateCommentDto {
  text: string;
  hasSpoiler?: boolean;
  parentId?: string;
}

export const commentReactionSchema = z.object({
  likes: z.number(),
  dislikes: z.number(),
  myReaction: z.enum(ReactionType).nullable(),
});

export type CommentReaction = z.infer<typeof commentReactionSchema>;
