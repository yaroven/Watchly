import { Injectable } from "@nestjs/common";
import { Role } from "@prisma/client";
import { PublicUrl, withPublicUrl } from "../../../common/utils/public-url.util";
import { Logged } from "../../../decorators/logged.decorator";
import { CommentService } from "../../../services/comment/comment.service";
import {
  CommentAuthorView,
  CommentInput,
  CommentPageQuery,
  CommentView,
} from "../../../services/comment/comment.types";
import { CommentSubject } from "../../../services/comment/utils/comment-subject.const";
import { ImageService } from "../../../services/image/image.service";
import { ReportService } from "../../../services/report/report.service";

export type CommentAuthorResponseView = PublicUrl<CommentAuthorView, "avatarKey", "avatarUrl">;

export type CommentResponseView = Omit<CommentView, "author" | "replies"> & {
  author: CommentAuthorResponseView;
  replies: CommentResponseView[];
};

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentService: CommentService,
    private readonly reportService: ReportService,
    private readonly imageService: ImageService,
  ) {}

  private toResponse(comment: CommentView): CommentResponseView {
    return {
      ...comment,
      author: withPublicUrl(comment.author, "avatarKey", "avatarUrl", (key) =>
        this.imageService.toPublicUrl(key),
      ),
      replies: comment.replies.map((reply) => this.toResponse(reply)),
    };
  }

  private toPage({ items, totalCount }: { items: CommentView[]; totalCount: number }): {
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
  async remove(commentId: string, userId: string, role?: Role): Promise<void> {
    await this.commentService.remove(commentId, userId, role);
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
