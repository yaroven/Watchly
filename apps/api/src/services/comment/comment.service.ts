import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Logged } from "../../decorators/logged.decorator";
import { Actor } from "../../models/actor.model";
import { Comment } from "../../models/comment.model";
import { CommentRepository } from "../../repositories/comment.repository";
import { CommentInput, CommentPageQuery, CommentWithAuthor } from "./comment.types";
import { CommentSubject, replySubject, titleSubject } from "./utils/comment-subject.const";

const titleOf = (subject: CommentSubject): string | undefined =>
  "titleId" in subject ? subject.titleId : undefined;

@Injectable()
export class CommentService {
  constructor(private readonly comments: CommentRepository) {}

  @Logged()
  async findForSubject(
    subject: CommentSubject,
    { page = 1, limit = 10, sort = "newest" }: CommentPageQuery,
    viewerId?: string,
  ): Promise<{ items: Comment[]; totalCount: number }> {
    const [rootIds, totalCount] = await Promise.all([
      this.comments.findRootIds(subject, sort, page, limit),
      this.comments.countFor(subject),
    ]);

    if (rootIds.length === 0) return { items: [], totalCount };

    const titleId = titleOf(subject);

    const [roots, replies] = await Promise.all([
      this.comments.findManyByIds(rootIds, viewerId, titleId),
      this.comments.findReplyPreviews(rootIds, viewerId, titleId),
    ]);

    const repliesByParent = new Map<string, Comment[]>();
    for (const reply of replies) {
      const siblings = repliesByParent.get(reply.parentId!) ?? [];
      siblings.push(new Comment(reply));
      repliesByParent.set(reply.parentId!, siblings);
    }

    const byId = new Map(roots.map((root) => [root.id, root]));
    const items = rootIds
      .map((id) => byId.get(id))
      .filter((root): root is CommentWithAuthor => Boolean(root))
      .map((root) => new Comment(root, repliesByParent.get(root.id) ?? []));

    return { items, totalCount };
  }

  @Logged()
  async create(
    titleId: string,
    userId: string,
    { text, hasSpoiler = false, parentId }: CommentInput,
  ): Promise<Comment> {
    const subject = parentId ? replySubject(parentId) : titleSubject(titleId);
    await this.assertAcceptsCommentsUnder(subject, titleId);

    return this.comments.create(subject, { userId, text, hasSpoiler }, titleId);
  }

  @Logged()
  async findReplies(
    commentId: string,
    { page = 1, limit = 10 }: { page?: number; limit?: number },
    viewerId?: string,
  ): Promise<{ items: Comment[]; totalCount: number }> {
    const parent = await this.readComment(commentId);

    const { rows, totalCount } = await this.comments.findReplies(
      replySubject(commentId),
      { page, limit },
      viewerId,
      titleOf(parent.subject()),
    );

    return { items: rows.map((reply) => new Comment(reply)), totalCount };
  }

  @Logged()
  async remove(commentId: string, actor: Actor): Promise<void> {
    const comment = await this.readComment(commentId);

    if (!comment.canBeDeletedBy(actor)) {
      throw new ForbiddenException("You can only delete your own comments");
    }

    await this.comments.delete(commentId, comment.subject());
  }

  @Logged()
  private async readComment(commentId: string): Promise<Comment> {
    const comment = await this.comments.findOne(commentId);
    if (!comment) throw new NotFoundException(`Comment with id ${commentId} not found`);

    return comment;
  }

  @Logged()
  private async assertAcceptsCommentsUnder(
    subject: CommentSubject,
    titleId: string,
  ): Promise<void> {
    if ("titleId" in subject) {
      if (!(await this.comments.titleExists(subject.titleId))) {
        throw new NotFoundException(`Title with id ${subject.titleId} not found`);
      }
      return;
    }

    const parent = await this.readComment(subject.parentId);
    if (!parent.acceptsReplies()) {
      throw new BadRequestException("Replies cannot be replied to — reply to the comment instead");
    }
    if (!parent.isInThread(titleId)) {
      throw new BadRequestException("That comment belongs to a different thread");
    }
  }
}
