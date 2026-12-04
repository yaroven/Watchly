import { Injectable } from "@nestjs/common";
import { Logged } from "../../../decorators/logged.decorator";
import { Actor } from "../../../models/actor.model";
import { Comment, PublicComment } from "../../../models/comment.model";
import { CommentService } from "../../../services/comment/comment.service";
import { CommentInput, CommentPageQuery } from "../../../services/comment/comment.types";
import { CommentSubject } from "../../../services/comment/utils/comment-subject.const";
import { ImageService } from "../../../services/image/image.service";
import { ReportService } from "../../../services/report/report.service";

export type CommentResponseView = PublicComment;

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentService: CommentService,
    private readonly reportService: ReportService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(comment: Comment): CommentResponseView {
    return comment.withPublicUrls((key) => this.imageService.toPublicUrl(key));
  }

  private toPage({ items, totalCount }: { items: Comment[]; totalCount: number }): {
    items: CommentResponseView[];
    totalCount: number;
  } {
    return { items: items.map((comment) => this.toResponse(comment)), totalCount };
  }

  @Logged()
  async create(titleId: string, userId: string, data: CommentInput): Promise<CommentResponseView> {
    return this.toResponse(await this.commentService.create(titleId, userId, data));
  }

  @Logged()
  async report(commentId: string, userId: string, reason?: string): Promise<void> {
    await this.reportService.submit(commentId, userId, reason);
  }

  @Logged()
  async remove(commentId: string, actor: Actor): Promise<void> {
    await this.commentService.remove(commentId, actor);
  }

  @Logged()
  async findForSubject(
    subject: CommentSubject,
    query: CommentPageQuery,
    viewerId?: string,
  ): Promise<{ items: CommentResponseView[]; totalCount: number }> {
    return this.toPage(await this.commentService.findForSubject(subject, query, viewerId));
  }

  @Logged()
  async findReplies(
    commentId: string,
    query: { page?: number; limit?: number },
    viewerId?: string,
  ): Promise<{ items: CommentResponseView[]; totalCount: number }> {
    return this.toPage(await this.commentService.findReplies(commentId, query, viewerId));
  }
}
