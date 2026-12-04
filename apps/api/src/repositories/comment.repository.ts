import { Injectable } from "@nestjs/common";
import { Logged } from "../decorators/logged.decorator";
import { Comment } from "../models/comment.model";
import { CommentWithAuthor } from "../services/comment/comment.types";
import { CommentSortMode } from "../services/comment/utils/comment-sort.const";
import {
  CommentSubject,
  countersSubjectOf,
  subjectWhere,
} from "../services/comment/utils/comment-subject.const";
import commentQuery from "../services/comment/utils/comment.query";
import { PrismaService } from "../services/prisma/prisma.service";
import { EngagementCountersRepository } from "./engagement-counters.repository";

@Injectable()
export class CommentRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly counters: EngagementCountersRepository,
  ) {}

  @Logged()
  async titleExists(titleId: string): Promise<boolean> {
    const title = await this.prisma.title.findUnique({
      where: { id: titleId },
      select: { id: true },
    });
    return title !== null;
  }

  @Logged()
  async countFor(subject: CommentSubject): Promise<number> {
    return this.prisma.comment.count({ where: subjectWhere(subject) });
  }

  @Logged()
  async findRootIds(
    subject: CommentSubject,
    sort: CommentSortMode,
    page: number,
    limit: number,
  ): Promise<string[]> {
    const skip = (page - 1) * limit;

    if (sort === "hottest") {
      const rows = await this.prisma.$queryRaw<{ id: string }[]>(
        commentQuery.hottestRootIds(subject, limit, skip),
      );
      return rows.map((row) => row.id);
    }

    const roots = await this.prisma.comment.findMany({
      where: subjectWhere(subject),
      orderBy: commentQuery.rootOrder(sort),
      skip,
      take: limit,
      select: { id: true },
    });
    return roots.map((root) => root.id);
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
    viewerId?: string,
    titleId?: string,
  ): Promise<CommentWithAuthor[]> {
    if (rootIds.length === 0) return [];

    const rows = await this.prisma.$queryRaw<{ id: string }[]>(
      commentQuery.replyPreviewIds(rootIds),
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
    const where = subjectWhere(parent);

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
