import { Logged } from "@decorators/logged.decorator";
import { Comment } from "@models/comment.model";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CommentSubject, CommentWithAuthor } from "@services/comment/comment.types";
import { PrismaService } from "@services/prisma/prisma.service";
import { ReactionTarget } from "@services/reaction/reaction.types";
import { EngagementCountersRepository } from "./engagement-counters.repository";
import commentQuery from "./queries/comment.query";

const countersSubjectOf = (subject: CommentSubject): ReactionTarget =>
  "titleId" in subject ? { titleId: subject.titleId } : { commentId: subject.parentId };

@Injectable()
export class CommentRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly counters: EngagementCountersRepository,
  ) {}

  @Logged()
  async exists(id: string): Promise<boolean> {
    const row = await this.prisma.comment.findUnique({ where: { id }, select: { id: true } });
    return row !== null;
  }

  @Logged()
  async countFor(subject: CommentSubject): Promise<number> {
    return this.prisma.comment.count({ where: commentQuery.forSubject(subject) });
  }

  @Logged()
  async findRootIdsByDate(
    subject: CommentSubject,
    order: Prisma.SortOrder,
    { page, limit }: { page: number; limit: number },
  ): Promise<string[]> {
    const roots = await this.prisma.comment.findMany({
      where: commentQuery.forSubject(subject),
      orderBy: commentQuery.byDate(order),
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true },
    });
    return roots.map((root) => root.id);
  }

  @Logged()
  async findHottestRootIds(
    subject: CommentSubject,
    { page, limit }: { page: number; limit: number },
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>(
      commentQuery.hottestRootIds(subject, limit, (page - 1) * limit),
    );
    return rows.map((row) => row.id);
  }

  @Logged()
  async findManyByIds(
    ids: string[],
    viewerId?: string,
    titleId?: string,
  ): Promise<CommentWithAuthor[]> {
    return this.prisma.comment.findMany({
      where: { id: { in: ids } },
      include: commentQuery.withViewer(viewerId, titleId),
    });
  }

  @Logged()
  async findReplyPreviews(
    rootIds: string[],
    perRoot: number,
    viewerId?: string,
    titleId?: string,
  ): Promise<CommentWithAuthor[]> {
    if (rootIds.length === 0) return [];

    const rows = await this.prisma.$queryRaw<{ id: string }[]>(
      commentQuery.replyPreviewIds(rootIds, perRoot),
    );

    if (rows.length === 0) return [];

    return this.prisma.comment.findMany({
      where: { id: { in: rows.map((row) => row.id) } },
      include: commentQuery.withViewer(viewerId, titleId),
      orderBy: { createdAt: "asc" },
    });
  }

  @Logged()
  async findReplies(
    parent: CommentSubject,
    { page, limit }: { page: number; limit: number },
    viewerId?: string,
    titleId?: string,
  ): Promise<{ rows: CommentWithAuthor[]; totalCount: number }> {
    const where = commentQuery.forSubject(parent);

    const [rows, totalCount] = (await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: commentQuery.withViewer(viewerId, titleId),
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.comment.count({ where }),
    ])) as [CommentWithAuthor[], number];

    return { rows, totalCount };
  }

  @Logged()
  async findOne(commentId: string): Promise<Comment | null> {
    const row = (await this.prisma.comment.findUnique({
      where: { id: commentId },
      include: commentQuery.withViewer(),
    })) as CommentWithAuthor | null;

    return row ? new Comment(row) : null;
  }

  @Logged()
  async create(
    subject: CommentSubject,
    data: { userId: string; text: string; hasSpoiler: boolean },
    titleId: string,
  ): Promise<Comment> {
    const row = await this.prisma.$transaction(async (tx) => {
      const created = (await tx.comment.create({
        data: { ...subject, ...data },
        include: commentQuery.withViewer(data.userId, titleId),
      })) as CommentWithAuthor;

      const counts = await this.counters.recomputeComments(countersSubjectOf(subject), tx);

      return { ...created, counters: counts };
    });

    return new Comment(row);
  }

  @Logged()
  async delete(commentId: string, subject: CommentSubject): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.comment.delete({ where: { id: commentId } });
      await this.counters.recomputeComments(countersSubjectOf(subject), tx);
    });
  }
}
