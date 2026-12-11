import { PageQuery } from "@common/pagination/pagination.types";
import { Comment as PrismaComment, User as PrismaUser, ReactionType } from "@prisma/client";
import { CommentSortMode } from "./enums/comment-sort-mode.enum";

export interface CommentPageQuery extends PageQuery {
  sort?: CommentSortMode;
}

export interface CommentInput {
  text: string;
  hasSpoiler?: boolean;
  parentId?: string;
}

export type CommentAuthorRow = Pick<PrismaUser, "id" | "email" | "displayName" | "avatarKey"> & {
  ratings?: { score: number }[];
};

export type CommentWithAuthor = PrismaComment & {
  user: CommentAuthorRow;
  counters?: { likes: number; dislikes: number; commentCount: number } | null;
  reactions?: { type: ReactionType }[];
};

export type CommentSubject = { titleId: string } | { parentId: string };
