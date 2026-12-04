import { Test } from "@nestjs/testing";
import { ReactionType } from "@prisma/client";
import {
  commentCounters,
  titleCounters,
} from "../../services/engagement/utils/engagement-counts.util";
import { PrismaService } from "../../services/prisma/prisma.service";
import { EngagementCountersRepository } from "../engagement-counters.repository";

describe("EngagementCountersRepository", () => {
  const titleId = "11111111-1111-4111-8111-111111111111";
  const commentId = "33333333-3333-4333-8333-333333333333";

  let service: EngagementCountersRepository;
  let prisma: {
    engagementCounters: { findUnique: jest.Mock; upsert: jest.Mock };
    reaction: { groupBy: jest.Mock };
    comment: { count: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      engagementCounters: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({ likes: 0, dislikes: 0, commentCount: 0 }),
      },
      reaction: { groupBy: jest.fn().mockResolvedValue([]) },
      comment: { count: jest.fn().mockResolvedValue(0) },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [EngagementCountersRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(EngagementCountersRepository);
  });

  afterEach(() => jest.clearAllMocks());

  describe("recomputeReactions", () => {
    it("counts the reaction rows on the subject's arc and writes them", async () => {
      prisma.reaction.groupBy.mockResolvedValue([
        { type: ReactionType.LIKE, _count: { _all: 4 } },
        { type: ReactionType.DISLIKE, _count: { _all: 1 } },
      ]);

      await service.recomputeReactions(titleCounters(titleId), prisma as never);

      expect(prisma.reaction.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { titleId } }),
      );
      expect(prisma.engagementCounters.upsert).toHaveBeenCalledWith({
        where: { titleId },
        create: { titleId, likes: 4, dislikes: 1 },
        update: { likes: 4, dislikes: 1 },
      });
    });

    it("writes a zero for a type with no rows left", async () => {
      prisma.reaction.groupBy.mockResolvedValue([
        { type: ReactionType.DISLIKE, _count: { _all: 2 } },
      ]);

      await service.recomputeReactions(commentCounters(commentId), prisma as never);

      expect(prisma.engagementCounters.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ update: { likes: 0, dislikes: 2 } }),
      );
    });
  });

  describe("recomputeComments", () => {
    it("counts a title's own comments", async () => {
      prisma.comment.count.mockResolvedValue(9);

      await service.recomputeComments(titleCounters(titleId), prisma as never);

      expect(prisma.comment.count).toHaveBeenCalledWith({ where: { titleId } });
      expect(prisma.engagementCounters.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ update: { commentCount: 9 } }),
      );
    });

    it("counts a comment's replies through the parent arc", async () => {
      await service.recomputeComments(commentCounters(commentId), prisma as never);

      expect(prisma.comment.count).toHaveBeenCalledWith({ where: { parentId: commentId } });
      expect(prisma.engagementCounters.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { commentId } }),
      );
    });

    it("touches only its own column, leaving the reaction counts standing", async () => {
      await service.recomputeComments(titleCounters(titleId), prisma as never);

      const [[call]] = prisma.engagementCounters.upsert.mock.calls as [
        [{ update: Record<string, unknown> }],
      ];
      expect(Object.keys(call.update)).toEqual(["commentCount"]);
    });
  });

  describe("countsForOne", () => {
    it("reads the row for the subject's arc", async () => {
      prisma.engagementCounters.findUnique.mockResolvedValue({
        likes: 2,
        dislikes: 1,
        commentCount: 5,
      });

      await expect(service.countsForOne(titleCounters(titleId), prisma as never)).resolves.toEqual({
        likes: 2,
        dislikes: 1,
        commentCount: 5,
      });
    });

    it("answers zeroes for a subject with no row yet", async () => {
      await expect(
        service.countsForOne(commentCounters(commentId), prisma as never),
      ).resolves.toEqual({
        likes: 0,
        dislikes: 0,
        commentCount: 0,
      });
    });
  });
});
