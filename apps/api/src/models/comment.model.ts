import {
  type Fields,
  type PresentsPublicUrls,
  ToPublicUrl,
} from "@models/utils/with-public-url.util";
import { ReactionType } from "@prisma/client";
import type { CommentSubject, CommentWithAuthor } from "@services/comment/comment.types";
import type { Actor } from "./actor.model";
import { CommentAuthor, type PublicCommentAuthor } from "./comment-author.model";

const subjectOfRow = (row: { titleId: string | null; parentId: string | null }): CommentSubject =>
  row.titleId ? { titleId: row.titleId } : { parentId: row.parentId! };

export type PublicComment = Omit<Fields<Comment>, "author" | "replies"> & {
  readonly author: PublicCommentAuthor;
  readonly replies: PublicComment[];
};

export class Comment implements PresentsPublicUrls<PublicComment> {
  readonly id: string;
  readonly author: CommentAuthor;
  readonly text: string;
  readonly hasSpoiler: boolean;
  readonly createdAt: Date;
  readonly likes: number;
  readonly dislikes: number;
  readonly myReaction: ReactionType | null;
  readonly replies: Comment[];
  readonly replyCount: number;
  readonly #subject: CommentSubject;

  constructor(row: CommentWithAuthor, replies: Comment[] = []) {
    this.id = row.id;
    this.author = new CommentAuthor(row.user);
    this.text = row.text;
    this.hasSpoiler = row.hasSpoiler;
    this.createdAt = row.createdAt;
    this.likes = row.counters?.likes ?? 0;
    this.dislikes = row.counters?.dislikes ?? 0;
    this.myReaction = row.reactions?.[0]?.type ?? null;
    this.replies = replies;
    this.replyCount = row.counters?.commentCount ?? 0;
    this.#subject = subjectOfRow(row);
  }

  subject(): CommentSubject {
    return this.#subject;
  }

  acceptsReplies(): boolean {
    return "titleId" in this.#subject;
  }

  isInThread(titleId: string): boolean {
    return "titleId" in this.#subject && this.#subject.titleId === titleId;
  }

  canBeDeletedBy(actor: Actor): boolean {
    return this.author.id === actor.id || actor.isAdmin();
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicComment {
    return {
      ...this,
      author: this.author.withPublicUrls(toUrl),
      replies: this.replies.map((reply) => reply.withPublicUrls(toUrl)),
    };
  }
}
