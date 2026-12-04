import { Actor } from "@models/actor.model";
import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { Role } from "@prisma/client";
import { CommentRepository } from "@repositories/comment.repository";
import { EngagementCountersRepository } from "@repositories/engagement-counters.repository";
import { PrismaService } from "../prisma/prisma.service";
import { CommentService } from "./comment.service";
import { CommentSortMode } from "./enums/comment-sort-mode.enum";
import { titleSubject } from "./utils/comment-subject.util";

describe("CommentService", () => {
  let service: CommentService;
  let prismaMock: jest.Mocked<PrismaService>;
  let txMock: {
    comment: {
      findMany: jest.Mock;
      deleteMany: jest.Mock;
      delete: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
    };
    report: { deleteMany: jest.Mock };
    reaction: { deleteMany: jest.Mock };
    engagementCounters: { findMany: jest.Mock; upsert: jest.Mock; deleteMany: jest.Mock };
  };

  const titleId = "11111111-1111-4111-8111-111111111111";
  const userId = "22222222-2222-4222-8222-222222222222";
  const commentId = "33333333-3333-4333-8333-333333333333";

  const author = { id: userId, email: "viewer@example.com", displayName: null, avatarKey: null };
  const rootComment = {
    id: commentId,
    titleId,
    userId,
    text: "Held up better than I expected",
    hasSpoiler: false,
    parentId: null,
    createdAt: new Date("2026-01-01"),
    user: author,
  };
  const storedComment = (fields: {
    userId?: string;
    titleId?: string | null;
    parentId?: string | null;
  }) => ({
    ...rootComment,
    ...fields,
    user: { ...author, id: fields.userId ?? userId },
  });

  beforeEach(async () => {
    txMock = {
      comment: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn(),
        delete: jest.fn(),
        findUnique: jest.fn().mockResolvedValue({ titleId, parentId: null }),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn(),
      },
      report: { deleteMany: jest.fn() },
      engagementCounters: {
        findMany: jest.fn().mockResolvedValue([]),
        upsert: jest.fn().mockResolvedValue({ likes: 0, dislikes: 0, commentCount: 0 }),
        deleteMany: jest.fn(),
      },
      reaction: { deleteMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentService,
        CommentRepository,
        EngagementCountersRepository,
        {
          provide: PrismaService,
          useValue: {
            title: { findUnique: jest.fn() },
            comment: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
              count: jest.fn(),
              create: jest.fn(),
              delete: jest.fn(),
              deleteMany: jest.fn(),
              groupBy: jest.fn(),
            },
            reaction: {
              findMany: jest.fn(),
              groupBy: jest.fn(),
              deleteMany: jest.fn(),
              upsert: jest.fn(),
            },
            report: { upsert: jest.fn(), deleteMany: jest.fn() },
            engagementCounters: {
              findMany: jest.fn().mockResolvedValue([]),
              upsert: jest.fn().mockResolvedValue({ likes: 0, dislikes: 0, commentCount: 0 }),
              deleteMany: jest.fn(),
            },
            titleRating: { findMany: jest.fn() },
            $queryRaw: jest.fn(),
            $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn(txMock)),
          },
        },
      ],
    }).compile();

    service = module.get(CommentService);
    prismaMock = module.get(PrismaService) as jest.Mocked<PrismaService>;

    (prismaMock.title.findUnique as jest.Mock).mockResolvedValue({ id: titleId });
    (prismaMock.comment.count as jest.Mock).mockResolvedValue(1);
    (prismaMock.reaction.groupBy as jest.Mock).mockResolvedValue([]);
    (prismaMock.reaction.findMany as jest.Mock).mockResolvedValue([]);
    (prismaMock.titleRating.findMany as jest.Mock).mockResolvedValue([]);
    (prismaMock.comment.groupBy as jest.Mock).mockResolvedValue([]);
    (prismaMock.$queryRaw as unknown as jest.Mock).mockResolvedValue([]);
  });

  afterEach(() => jest.clearAllMocks());

  describe("findForSubject", () => {
    const mockPage = (
      roots: Record<string, unknown>[] = [rootComment],
      replies: Record<string, unknown>[] = [],
    ) => {
      (prismaMock.$queryRaw as unknown as jest.Mock).mockResolvedValue(
        replies.map((reply) => ({ id: reply.id as string })),
      );
      (prismaMock.comment.findMany as jest.Mock)
        .mockReset()
        .mockResolvedValueOnce(roots.map((root) => ({ id: root.id as string })))
        .mockResolvedValueOnce(roots)
        .mockResolvedValueOnce(replies);
    };

    beforeEach(() => mockPage());

    describe("should nest replies under their parent", () => {
      it("if the page has any", async () => {
        const reply = { ...rootComment, id: "reply-1", parentId: commentId, text: "Agreed" };

        mockPage(
          [{ ...rootComment, counters: { likes: 0, dislikes: 0, commentCount: 7 } }],
          [reply],
        );

        const { items } = await service.findForSubject(titleSubject(titleId), {
          page: 1,
          limit: 10,
        });

        expect(items).toHaveLength(1);
        expect(items[0].replies).toHaveLength(1);
        expect(items[0].replies[0].text).toBe("Agreed");
        expect(items[0].replyCount).toBe(7);
      });
    });

    describe("should fall back to the email local part", () => {
      it("if the author never set a display name", async () => {
        const { items } = await service.findForSubject(titleSubject(titleId), {
          page: 1,
          limit: 10,
        });

        expect(items[0].author.name).toBe("viewer");
      });
    });

    describe("should show the author's current score", () => {
      it("if they have rated the title", async () => {
        mockPage([{ ...rootComment, user: { ...author, ratings: [{ score: 8 }] } }]);

        const { items } = await service.findForSubject(titleSubject(titleId), {
          page: 1,
          limit: 10,
        });

        expect(items[0].author.score).toBe(8);
      });

      it("asking for it in the same read, scoped to this title", async () => {
        await service.findForSubject(titleSubject(titleId), { page: 1, limit: 10 });

        const [{ include }] = (prismaMock.comment.findMany as jest.Mock).mock.calls[1] as [
          { include: { user: { select: Record<string, unknown> } } },
        ];
        expect(include.user.select.ratings).toEqual({
          where: { titleId },
          select: { score: true },
        });
      });

      it("and not asking at all for a thread that is not a title's", async () => {
        (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
          storedComment({
            titleId: null,
            parentId: "root-1",
          }),
        );
        (prismaMock.comment.findMany as jest.Mock).mockReset().mockResolvedValue([]);

        await service.findReplies(commentId, { page: 1, limit: 10 });

        const calls = (prismaMock.comment.findMany as jest.Mock).mock.calls as [
          { include: { user: { select: Record<string, unknown> } } },
        ][];
        for (const [{ include }] of calls) {
          expect(include.user.select).not.toHaveProperty("ratings");
        }
      });
    });

    describe("should report no reaction of their own", () => {
      it("if the caller is anonymous, without querying for one", async () => {
        const { items } = await service.findForSubject(titleSubject(titleId), {
          page: 1,
          limit: 10,
        });

        expect(items[0].myReaction).toBeNull();
        expect(prismaMock.reaction.findMany).not.toHaveBeenCalled();
      });
    });

    describe("should cap the replies it ships", () => {
      it("so one busy thread cannot bloat the page", async () => {
        mockPage();

        await service.findForSubject(titleSubject(titleId), { page: 1, limit: 10 });

        const [query] = (prismaMock.$queryRaw as unknown as jest.Mock).mock.calls.at(-1) as [
          { sql: string; values: unknown[] },
        ];
        expect(query.sql).toContain("ROW_NUMBER()");
        expect(query.values).toContain(3);
      });
    });

    describe("should rank by likes alone", () => {
      it("if sorting by hottest, since a dislike pile-on is not popularity", async () => {
        (prismaMock.$queryRaw as unknown as jest.Mock)
          .mockResolvedValueOnce([{ id: commentId }])
          .mockResolvedValue([]);
        (prismaMock.comment.findMany as jest.Mock)
          .mockReset()
          .mockResolvedValueOnce([rootComment])
          .mockResolvedValueOnce([]);

        const { items } = await service.findForSubject(titleSubject(titleId), {
          page: 1,
          limit: 10,
          sort: CommentSortMode.HOTTEST,
        });

        expect(prismaMock.$queryRaw).toHaveBeenCalled();
        expect(items[0].id).toBe(commentId);
      });
    });
  });

  describe("create", () => {
    const otherTitleId = "44444444-4444-4444-8444-444444444444";

    beforeEach(() => {
      txMock.comment.create.mockResolvedValue(rootComment);
    });

    it("should hang a comment without a parent off the title", async () => {
      await service.create(titleId, userId, { text: "hi" });

      expect(txMock.comment.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ titleId, userId }) }),
      );
    });

    it("should hang a comment with a parent off that parent", async () => {
      (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
        storedComment({ titleId, parentId: null }),
      );

      await service.create(titleId, userId, { text: "hi", parentId: commentId });

      const [{ data }] = txMock.comment.create.mock.calls[0] as [{ data: Record<string, unknown> }];
      expect(data).toMatchObject({ parentId: commentId, userId });
      expect(data).not.toHaveProperty("titleId");
    });

    it("should recount the parent comment's replies, not the title's comments, for a reply", async () => {
      (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
        storedComment({ titleId, parentId: null }),
      );

      await service.create(titleId, userId, { text: "hi", parentId: commentId });

      expect(txMock.comment.count).toHaveBeenCalledWith({ where: { parentId: commentId } });
      expect(txMock.engagementCounters.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { commentId } }),
      );
    });

    it("should recount the title's comments for a comment without a parent", async () => {
      await service.create(titleId, userId, { text: "hi" });

      expect(txMock.comment.count).toHaveBeenCalledWith({ where: { titleId } });
      expect(txMock.engagementCounters.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { titleId } }),
      );
    });

    it("should refuse a reply to a reply, since threads are one level deep", async () => {
      (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
        storedComment({
          titleId: null,
          parentId: "some-other-comment",
        }),
      );

      const action = service.create(titleId, userId, { text: "hi", parentId: commentId });

      await expect(action).rejects.toThrow("Replies cannot be replied to");
      expect(txMock.comment.create).not.toHaveBeenCalled();
    });

    it("should refuse a reply whose parent belongs to another title", async () => {
      (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
        storedComment({
          titleId: otherTitleId,
          parentId: null,
        }),
      );

      const action = service.create(titleId, userId, { text: "hi", parentId: commentId });

      await expect(action).rejects.toThrow("That comment belongs to a different thread");
      expect(txMock.comment.create).not.toHaveBeenCalled();
    });

    it("should refuse a reply to a parent that is gone", async () => {
      (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.create(titleId, userId, { text: "hi", parentId: commentId }),
      ).rejects.toThrow(NotFoundException);
    });

    it("should store the spoiler flag instead of leaving the warning to the text", async () => {
      await service.create(titleId, userId, { text: "the dog dies", hasSpoiler: true });

      expect(txMock.comment.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ hasSpoiler: true }) }),
      );
    });
  });

  describe("the date sorts", () => {
    const orderOf = () => {
      const [[args]] = (prismaMock.comment.findMany as jest.Mock).mock.calls as [
        [{ orderBy: unknown }],
      ];
      return args.orderBy;
    };

    beforeEach(() => (prismaMock.comment.findMany as jest.Mock).mockReset().mockResolvedValue([]));

    it("should page the newest roots first by default", async () => {
      await service.findForSubject(titleSubject(titleId), {});

      expect(orderOf()).toEqual({ createdAt: "desc" });
      expect(prismaMock.$queryRaw).not.toHaveBeenCalled();
    });

    it("should page the oldest roots first when asked", async () => {
      await service.findForSubject(titleSubject(titleId), { sort: CommentSortMode.OLDEST });

      expect(orderOf()).toEqual({ createdAt: "asc" });
    });

    it("should skip to the requested page", async () => {
      await service.findForSubject(titleSubject(titleId), { page: 3, limit: 5 });

      expect(prismaMock.comment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 }),
      );
    });
  });

  describe("the hottest sort", () => {
    it("should rank on the cached like counter, joined by the comment arc", async () => {
      await service.findForSubject(titleSubject(titleId), { sort: CommentSortMode.HOTTEST });

      const [query] = (prismaMock.$queryRaw as unknown as jest.Mock).mock.calls[0] as [
        { sql: string; values: unknown[] },
      ];

      expect(query.sql).toContain('"EngagementCounters"');
      expect(query.sql).toContain('e."commentId" = c."id"');
      expect(query.sql).toContain('c."titleId"');

      expect(query.values).toContain(titleId);
    });
  });

  describe("remove", () => {
    describe("should throw ForbiddenException", () => {
      it("if the comment belongs to someone else and the caller is not an admin", async () => {
        (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
          storedComment({
            userId: "someone-else",
          }),
        );

        const action = service.remove(commentId, new Actor(userId, Role.USER));

        await expect(action).rejects.toThrow(ForbiddenException);
        expect(txMock.comment.deleteMany).not.toHaveBeenCalled();
      });
    });

    describe("should delete it anyway", () => {
      it("if the caller is an admin", async () => {
        (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
          storedComment({
            userId: "someone-else",
          }),
        );

        await service.remove(commentId, new Actor(userId, Role.ADMIN));

        expect(txMock.comment.delete).toHaveBeenCalledWith({ where: { id: commentId } });
      });
    });

    describe("should let the database take the rest", () => {
      it("deleting the row and recomputing the parent's count", async () => {
        (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
          storedComment({
            userId,
            titleId,
            parentId: null,
          }),
        );

        await service.remove(commentId, new Actor(userId, Role.USER));

        expect(txMock.comment.delete).toHaveBeenCalledWith({ where: { id: commentId } });
        expect(txMock.engagementCounters.upsert).toHaveBeenCalledWith(
          expect.objectContaining({ where: { titleId } }),
        );
      });

      it("in one transaction, not on the base client", async () => {
        (prismaMock.comment.findUnique as jest.Mock).mockResolvedValue(
          storedComment({
            userId,
            titleId,
            parentId: null,
          }),
        );

        await service.remove(commentId, new Actor(userId, Role.USER));

        expect(prismaMock.comment.delete).not.toHaveBeenCalled();
      });
    });
  });
});
